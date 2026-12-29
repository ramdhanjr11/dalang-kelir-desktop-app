import type { Chat, Draft } from '../../../../shared/chat';
import type { AppEvent, NewEvent } from '../../../../shared/events';
import type { MessageFile } from '../../../../shared/message-file';
import type { EventBus } from '../../../platform/event-bus';
import type { BoardService } from '../../board';
import type { ProjectService } from '../../projects';
import type { RulesService, Spending } from '../../rules';
import { Refusal } from '../../../refusal';
import type { AgentProvider } from '../agent-provider';
import { ChatHistory } from './chat-history';
import { DalangSession } from './dalang-session';
import type { Supervisor } from '../runs/supervisor';

export interface DalangDependencies {
  bus: EventBus;
  board: BoardService;
  projects: ProjectService;
  provider: AgentProvider;
  supervisor: Supervisor;
  rules: RulesService;
  spending: Spending;
}

type ChatEvent = Extract<NewEvent, { type: `chat.${string}` }>;
type WithoutOrigin<Event> = Event extends unknown ? Omit<Event, 'version' | 'projectId'> : never;
export type ChatRecord = WithoutOrigin<ChatEvent>;

/** The one agent the user talks to, once per project. */
export class Dalang {
  readonly #sessions = new Map<string, DalangSession>();
  readonly #history = new ChatHistory();
  readonly #dependencies: DalangDependencies;
  #tellDraft: (draft: Draft) => void = () => undefined;

  constructor(dependencies: DalangDependencies) {
    this.#dependencies = dependencies;
    dependencies.bus.follow(this.#history);
    dependencies.bus.onRecorded((events) => {
      events.forEach(this.#passOn);
    });
  }

  isThinking(projectId: string): boolean {
    return this.#sessions.get(projectId)?.isThinking ?? false;
  }

  read(projectId: string, limit = Infinity): Chat {
    const session = this.#sessions.get(projectId);
    return {
      ...this.#history.read(projectId, limit),
      isThinking: this.isThinking(projectId),
      contextPercent: session?.contextPercent,
    };
  }

  say(projectId: string, text: string, files: MessageFile[] = []): void {
    const project = this.#dependencies.projects.get(projectId);
    this.#dependencies.projects.checkCanRun(projectId);
    if (this.#isOverLimit(projectId)) throw new Refusal('daily_limit');
    const session =
      this.#sessions.get(projectId) ??
      new DalangSession({
        ...this.#dependencies,
        history: this.#history,
        project,
        onDraft: (text) => {
          const after = this.#history.findNewest(projectId)?.id;
          this.#tellDraft({ projectId, after, text });
        },
      });
    this.#sessions.set(projectId, session);
    session.sayFromUser(text, files);
  }

  /** Tells what Dalang is writing. None of it is stored before it is finished. */
  onDraft(listener: (draft: Draft) => void): void {
    this.#tellDraft = listener;
  }

  /** Stops the current answer. The conversation and waiting messages stay. */
  interrupt(projectId: string): void {
    this.#sessions.get(projectId)?.interrupt();
  }

  /** The next message opens a new session that gets the conversation so far. */
  async handOver(projectId: string): Promise<void> {
    const { id } = this.#dependencies.projects.get(projectId);
    this.#dependencies.projects.checkHere(id);
    await this.stop(id);
    this.#dependencies.bus.record({
      type: 'chat.handed_over',
      version: 1,
      projectId: id,
      payload: {},
    });
  }

  async stop(projectId: string): Promise<void> {
    const session = this.#sessions.get(projectId);
    this.#sessions.delete(projectId);
    await session?.stop();
  }

  /** Ends the conversations of projects that another computer has taken. */
  abandonMoved(): void {
    for (const projectId of this.#sessions.keys()) {
      if (!this.#dependencies.projects.findHome(projectId).isHere) void this.stop(projectId);
    }
  }

  async stopAll(): Promise<void> {
    const sessions = [...this.#sessions.values()];
    this.#sessions.clear();
    await Promise.all(sessions.map((session) => session.stop()));
  }

  #isOverLimit(projectId: string): boolean {
    const { rules, spending } = this.#dependencies;
    const { dailyLimitUsd } = rules.read(projectId);
    return dailyLimitUsd !== null && spending.read(projectId) >= dailyLimitUsd;
  }

  /** Dalang hears how the agents that it started got on, so it can report and go on. */
  readonly #passOn = ({ type, projectId, payload }: AppEvent): void => {
    if (type !== 'agent.stopped' || this.#isOverLimit(projectId)) return;
    this.#sessions.get(projectId)?.reportStop(payload.taskId, payload.stop);
  };
}
