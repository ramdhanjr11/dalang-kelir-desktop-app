import type { Chat } from '../../../shared/chat';
import type { AppEvent, NewEvent } from '../../../shared/events';
import type { EventBus } from '../../platform/event-bus';
import type { BoardService } from '../board';
import type { ProjectService } from '../projects';
import type { AgentProvider } from './agent-provider';
import { ChatHistory } from './chat-history';
import { DalangSession } from './dalang-session';
import type { Supervisor } from './supervisor';

export interface DalangDependencies {
  bus: EventBus;
  board: BoardService;
  projects: ProjectService;
  provider: AgentProvider;
  supervisor: Supervisor;
}

type ChatEvent = Extract<NewEvent, { type: `chat.${string}` }>;
type WithoutOrigin<Event> = Event extends unknown ? Omit<Event, 'version' | 'projectId'> : never;
export type ChatRecord = WithoutOrigin<ChatEvent>;

/** The one agent the user talks to, once per project. */
export class Dalang {
  readonly #sessions = new Map<string, DalangSession>();
  readonly #history = new ChatHistory();
  readonly #dependencies: DalangDependencies;

  constructor(dependencies: DalangDependencies) {
    this.#dependencies = dependencies;
    dependencies.bus.follow(this.#history.apply);
    dependencies.bus.onRecorded((events) => {
      events.forEach(this.#passOn);
    });
  }

  read(projectId: string): Chat {
    const isThinking = this.#sessions.get(projectId)?.isThinking ?? false;
    return { messages: this.#history.read(projectId), isThinking };
  }

  say(projectId: string, text: string): void {
    const project = this.#dependencies.projects.get(projectId);
    const session =
      this.#sessions.get(projectId) ??
      new DalangSession(this.#dependencies, this.#history, project);
    this.#sessions.set(projectId, session);
    session.sayFromUser(text);
  }

  async stopAll(): Promise<void> {
    const sessions = [...this.#sessions.values()];
    this.#sessions.clear();
    await Promise.all(sessions.map((session) => session.stop()));
  }

  /** Dalang hears how the agents that it started got on, so it can report and go on. */
  readonly #passOn = ({ type, projectId, payload }: AppEvent): void => {
    if (type !== 'agent.stopped') return;
    this.#sessions.get(projectId)?.reportStop(payload.taskId, payload.stop);
  };
}
