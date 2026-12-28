import type { AgentFailure, AgentStop } from '../../../shared/agent';
import type { Project } from '../../../shared/board';
import type { AgentEvent, AgentSession } from './agent-provider';
import type { ChatHistory } from './chat-history';
import type { ChatRecord, DalangDependencies } from './dalang';
import { createDalangTools } from './dalang-tools';
import { checkFileTool } from './file-policy';
import { writeDalangInstructions } from './instructions';

// Becomes a rule per project in issue #16.
const MODEL = 'claude-opus-5-6';
const readingTools = ['Read', 'Glob', 'Grep'];

/** Dalang in one project. Messages wait their turn, so every answer belongs to one message. */
export class DalangSession {
  readonly #dependencies: DalangDependencies;
  readonly #history: ChatHistory;
  readonly #project: Project;
  readonly #waiting: string[] = [];
  readonly #started = new Set<string>();
  #session: AgentSession | undefined;
  #current: string | undefined;
  #isResuming = false;

  constructor(dependencies: DalangDependencies, history: ChatHistory, project: Project) {
    this.#dependencies = dependencies;
    this.#history = history;
    this.#project = project;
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
    if (!this.#started.delete(taskId) || reason === 'paused') return;
    const { title } = this.#dependencies.board.get({ projectId: this.#project.id, taskId });
    this.#waiting.push(
      `[App] The agent of "${title}" (${taskId}) stopped: ${failure ?? reason}. It said:\n${detail}\n\nStart what can go on now, if the user asked for it. Then tell the user in one or two sentences.`,
    );
    this.#next();
  }

  async stop(): Promise<void> {
    const session = this.#session;
    const wasThinking = this.isThinking;
    this.#session = undefined;
    this.#current = undefined;
    this.#waiting.length = 0;
    await session?.stop();
    if (wasThinking) this.#record({ type: 'chat.turn_ended', payload: { costUsd: 0 } });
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
    this.#session ??= this.#open();
    this.#session.send(this.#current);
  }

  #open(): AgentSession {
    const { board, provider, supervisor } = this.#dependencies;
    const { id: projectId, folder } = this.#project;
    const resume = this.#history.findSession(projectId);
    this.#isResuming = resume !== undefined;
    const session = provider.open({
      folder,
      instructions: writeDalangInstructions(this.#project),
      model: MODEL,
      ...(resume && { resume }),
      builtInTools: readingTools,
      appTools: createDalangTools({
        projectId,
        board,
        supervisor,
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
    return session;
  }

  readonly #handle = (event: AgentEvent): void => {
    switch (event.type) {
      case 'started':
        this.#isResuming = false;
        this.#record({
          type: 'chat.session_started',
          payload: { sessionId: event.sessionId },
        });
        break;
      case 'said':
        this.#record({ type: 'chat.dalang_said', payload: { text: event.text } });
        break;
      case 'turn_ended':
        this.#current = undefined;
        this.#record({ type: 'chat.turn_ended', payload: { costUsd: event.costUsd } });
        this.#next();
        break;
      case 'failed':
        this.#fail(event.reason, event.detail);
        break;
      case 'used_tool':
        break;
    }
  };

  #fail(reason: AgentFailure, detail: string): void {
    const session = this.#session;
    const lost = this.#current;
    this.#session = undefined;
    this.#current = undefined;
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
