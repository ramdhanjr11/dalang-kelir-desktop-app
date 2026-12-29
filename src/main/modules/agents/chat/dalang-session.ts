import type { AgentFailure, AgentStop } from '../../../../shared/agent';
import type { MessageFile } from '../../../../shared/message-file';
import type { Project } from '../../../../shared/board';
import type { AgentEvent, AgentSession } from '../agent-provider';
import { Allowance } from './allowance';
import type { ChatHistory } from './chat-history';
import type { ChatRecord, DalangDependencies } from './dalang';
import { openDalang } from './open-dalang';
import { writeStopReport } from '../instructions';

const INTERRUPT_LIMIT_MS = 5_000;

interface DalangSessionOptions extends DalangDependencies {
  history: ChatHistory;
  project: Project;
  onDraft: (text: string) => void;
}

interface Outgoing {
  text: string;
  files?: readonly MessageFile[];
}

/** Dalang in one project. Messages wait their turn, so every answer belongs to one message. */
export class DalangSession {
  readonly #dependencies: DalangSessionOptions;
  readonly #history: ChatHistory;
  readonly #project: Project;
  readonly #waiting: Outgoing[] = [];
  readonly #started = new Set<string>();
  readonly #allowance: Allowance;
  #session: AgentSession | undefined;
  #model = '';
  #current: Outgoing | undefined;
  #isResuming = false;
  #draft = '';
  contextPercent: number | undefined;
  #interruptLimit: NodeJS.Timeout | undefined;

  constructor(options: DalangSessionOptions) {
    this.#dependencies = options;
    this.#history = options.history;
    this.#project = options.project;
    this.#allowance = new Allowance({ ...options, projectId: options.project.id });
  }

  get isThinking(): boolean {
    return this.#current !== undefined;
  }

  sayFromUser(text: string, files: MessageFile[]): void {
    const earlier = this.#session ? '' : this.#recall();
    this.#waiting.push({ text: earlier + text, files });
    this.#next();
    this.#record({ type: 'chat.you_said', payload: { text } });
    const names = files.map(({ name }) => name);
    if (names.length > 0) this.#record({ type: 'chat.you_attached', payload: { names } });
  }

  /** Only for tasks that Dalang started itself. */
  reportStop(taskId: string, stop: AgentStop): void {
    // It may go on later, also with another model.
    if (stop.reason === 'paused' || !this.#started.delete(taskId)) return;
    const { title } = this.#dependencies.board.get({ projectId: this.#project.id, taskId });
    this.#waiting.push({ text: writeStopReport(`"${title}" (${taskId})`, stop) });
    this.#next();
  }

  /** Ends only the current answer. What was written until now stays in the chat. */
  interrupt(): void {
    if (!this.isThinking || this.#interruptLimit) return;
    this.#record({ type: 'chat.you_stopped', payload: { text: this.#draft } });
    this.#draft = '';
    if (!this.#session) {
      this.#settle();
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
    this.#settle();
    this.#waiting.length = 0;
    const costUsd = (await session?.stop()) ?? 0;
    if (wasThinking) this.#record({ type: 'chat.turn_ended', payload: { costUsd } });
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

  /** The end of an answer. The cost is the total of the session so far, if it is known. */
  #settle(costUsd?: number): void {
    this.#current = undefined;
    this.#allowance.settle(() => {
      if (costUsd !== undefined) this.#record({ type: 'chat.turn_ended', payload: { costUsd } });
    });
  }

  /** Opens a new session first if the rules name another model or leave another budget now. */
  async #deliver(message: Outgoing): Promise<void> {
    const { dalangModel } = this.#dependencies.rules.read(this.#project.id);
    const allowance = this.#allowance.take();
    if (!allowance) {
      this.#fail('over_budget', '');
      return;
    }
    const { budgetUsd } = allowance;
    const old = this.#session;
    if (old && (this.#model !== dalangModel || !this.#allowance.fits(budgetUsd))) {
      this.#session = undefined;
      await old.stop();
      // Someone may have pressed Stop all in the meantime.
      if (this.#current !== message) return;
    }
    this.#session ??= this.#open(dalangModel, budgetUsd);
    this.#session.send(message.text, message.files);
  }

  #open(model: string, budgetUsd: number | undefined): AgentSession {
    this.#model = model;
    this.#allowance.open(budgetUsd);
    this.contextPercent = undefined;
    this.#record({ type: 'chat.model_chosen', payload: { model } });
    const resume = this.#history.findSession(this.#project.id);
    this.#isResuming = resume !== undefined;
    return openDalang(this.#dependencies, {
      project: this.#project,
      model,
      budgetUsd,
      resume,
      onStarted: (taskId) => this.#started.add(taskId),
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
    this.#settle(costUsd);
    this.#next();
  }

  #fail(reason: AgentFailure, detail: string): void {
    const session = this.#session;
    const lost = this.#current;
    this.#session = undefined;
    this.#settle();
    this.#draft = '';
    void session?.stop().then((costUsd) => {
      if (costUsd !== undefined) this.#record({ type: 'chat.turn_ended', payload: { costUsd } });
    });
    if (this.#isResuming && reason === 'stopped_unexpectedly') {
      // The old session is gone, but the log still knows what was said.
      this.#isResuming = false;
      this.#record({ type: 'chat.failed', payload: { failure: 'history_missing', detail } });
      if (lost) this.#waiting.unshift({ ...lost, text: this.#recall() + lost.text });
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
