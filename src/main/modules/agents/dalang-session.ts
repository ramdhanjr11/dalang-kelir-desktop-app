import type { AgentFailure, AgentStop } from '../../../shared/agent';
import type { Project } from '../../../shared/board';
import type { AgentEvent, AgentSession } from './agent-provider';
import type { ChatHistory } from './chat-history';
import type { ChatRecord, DalangDependencies } from './dalang';
import { createDalangTools } from './dalang-tools';
import { checkFileTool } from './file-policy';
import { writeDalangInstructions } from './instructions';

const readingTools = ['Read', 'Glob', 'Grep'];
const INTERRUPT_LIMIT_MS = 5_000;

interface DalangSessionOptions extends DalangDependencies {
  history: ChatHistory;
  project: Project;
  onDraft: (text: string) => void;
}

/** Dalang in one project. Messages wait their turn, so every answer belongs to one message. */
export class DalangSession {
  readonly #dependencies: DalangSessionOptions;
  readonly #history: ChatHistory;
  readonly #project: Project;
  readonly #waiting: string[] = [];
  readonly #started = new Set<string>();
  #session: AgentSession | undefined;
  #model = '';
  #current: string | undefined;
  #isResuming = false;
  #draft = '';
  contextPercent: number | undefined;
  #interruptLimit: NodeJS.Timeout | undefined;

  constructor(options: DalangSessionOptions) {
    this.#dependencies = options;
    this.#history = options.history;
    this.#project = options.project;
  }

  get isThinking(): boolean {
    return this.#current !== undefined;
  }

  sayFromUser(text: string): void {
    const earlier = this.#session ? '' : this.#recall();
    this.#waiting.push(earlier + text);
    this.#next();
    this.#record({ type: 'chat.you_said', payload: { text } });
  }

  /** Only for tasks that Dalang started itself. */
  reportStop(taskId: string, { reason, failure, detail }: AgentStop): void {
    // It may go on later, also with another model.
    if (reason === 'paused' || !this.#started.delete(taskId)) return;
    const { title } = this.#dependencies.board.get({ projectId: this.#project.id, taskId });
    this.#waiting.push(
      `[App] The agent of "${title}" (${taskId}) stopped: ${failure ?? reason}. It said:\n${detail}\n\nStart what can go on now, if the user asked for it. Then tell the user in one or two sentences.`,
    );
    this.#next();
  }

  /** Ends only the current answer. What was written until now stays in the chat. */
  interrupt(): void {
    if (!this.isThinking || this.#interruptLimit) return;
    this.#record({ type: 'chat.you_stopped', payload: { text: this.#draft } });
    this.#draft = '';
    if (!this.#session) {
      this.#current = undefined;
      this.#next();
      return;
    }
    this.#interruptLimit = setTimeout(() => void this.stop(), INTERRUPT_LIMIT_MS);
    this.#session.interrupt();
  }

  async stop(): Promise<void> {
    this.#endInterrupt();
    const session = this.#session;
    const wasThinking = this.isThinking;
    this.#session = undefined;
    this.#current = undefined;
    this.#waiting.length = 0;
    await session?.stop();
    if (wasThinking) this.#record({ type: 'chat.turn_ended', payload: { costUsd: 0 } });
  }

  #endInterrupt(): void {
    clearTimeout(this.#interruptLimit);
    this.#interruptLimit = undefined;
  }

  /** For a new session that has no earlier one to go on with. */
  #recall(): string {
    if (this.#history.findSession(this.#project.id)) return '';
    const summary = this.#history.summarize(this.#project.id);
    return summary && `Your conversation with the user so far:\n${summary}\n\nThe user now says:\n`;
  }

  #next(): void {
    if (this.isThinking) return;
    this.#current = this.#waiting.shift();
    if (this.#current === undefined) return;
    void this.#deliver(this.#current);
  }

  /** Opens a new session first if the rules name another model now. */
  async #deliver(text: string): Promise<void> {
    const { dalangModel } = this.#dependencies.rules.read(this.#project.id);
    const old = this.#session;
    if (old && this.#model !== dalangModel) {
      this.#session = undefined;
      await old.stop();
      // Someone may have pressed Stop all in the meantime.
      if (this.#current !== text) return;
    }
    this.#session ??= this.#open(dalangModel);
    this.#session.send(text);
  }

  #open(model: string): AgentSession {
    const { board, provider, supervisor, rules } = this.#dependencies;
    this.#model = model;
    this.contextPercent = undefined;
    this.#record({ type: 'chat.model_chosen', payload: { model } });
    const { id: projectId, folder } = this.#project;
    const resume = this.#history.findSession(projectId);
    this.#isResuming = resume !== undefined;
    return provider.open({
      folder,
      instructions: writeDalangInstructions(this.#project),
      model,
      ...(resume && { resume }),
      isChat: true,
      builtInTools: readingTools,
      appTools: createDalangTools({
        projectId,
        board,
        supervisor,
        rules,
        onStarted: (taskId) => this.#started.add(taskId),
      }),
      checkTool: (request) =>
        Promise.resolve(
          readingTools.includes(request.tool)
            ? checkFileTool(folder, request)
            : { allowed: false, message: 'Let an agent do this.' },
        ),
      onEvent: this.#handle,
    });
  }

  readonly #handle = (event: AgentEvent): void => {
    // A stopped answer may still say something, or call its own end a failure.
    const isEnd = event.type === 'turn_ended' || event.type === 'context_used';
    if (this.#interruptLimit && !isEnd) return;
    switch (event.type) {
      case 'started':
        this.#isResuming = false;
        this.#record({
          type: 'chat.session_started',
          payload: { sessionId: event.sessionId },
        });
        break;
      case 'draft_started':
        this.#draft = '';
        break;
      case 'drafted':
        this.#draft += event.text;
        this.#dependencies.onDraft(this.#draft);
        break;
      case 'said':
        this.#draft = '';
        this.#record({ type: 'chat.dalang_said', payload: { text: event.text } });
        break;
      case 'context_used':
        this.contextPercent = event.percent;
        break;
      case 'turn_ended':
        this.#endTurn(event.costUsd);
        break;
      case 'failed':
        this.#fail(event.reason, event.detail);
        break;
      case 'used_tool':
        this.#record({
          type: 'chat.dalang_did',
          payload: { tool: event.tool, detail: event.detail },
        });
        break;
    }
  };

  #endTurn(costUsd: number): void {
    this.#endInterrupt();
    this.#current = undefined;
    this.#record({ type: 'chat.turn_ended', payload: { costUsd } });
    this.#next();
  }

  #fail(reason: AgentFailure, detail: string): void {
    const session = this.#session;
    const lost = this.#current;
    this.#session = undefined;
    this.#current = undefined;
    this.#draft = '';
    void session?.stop();
    if (this.#isResuming && reason === 'stopped_unexpectedly') {
      // The old session is gone, but the log still knows what was said.
      this.#isResuming = false;
      this.#record({ type: 'chat.failed', payload: { failure: 'history_missing', detail } });
      if (lost !== undefined) this.#waiting.unshift(this.#recall() + lost);
      this.#next();
      return;
    }
    this.#waiting.length = 0;
    this.#record({ type: 'chat.failed', payload: { failure: reason, detail } });
  }

  #record(event: ChatRecord): void {
    this.#dependencies.bus.record({ ...event, version: 1, projectId: this.#project.id });
  }
}
