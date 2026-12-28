import type { AgentFailure, AgentStop } from '../../../shared/agent';
import type { Project } from '../../../shared/board';
import type { NewEvent } from '../../../shared/events';
import type { EventBus } from '../../platform/event-bus';
import type { BoardService, TaskRef } from '../board';
import type { Broker } from '../vault';
import { createActionTools } from './action-tools';
import type { AgentEvent, AgentProvider, AgentSession } from './agent-provider';
import { checkFileTool, fileTools } from './file-policy';
import { continueMessage, writeFirstMessage, writeInstructions } from './instructions';
import { createTaskTools } from './task-tools';
import { branchOf, type Workspaces } from './workspaces.adapter';

// Becomes a rule per agent in issue #16.
const MODEL = 'claude-opus-5-6';

export interface RunDependencies {
  bus: EventBus;
  board: BoardService;
  broker: Broker;
  provider: AgentProvider;
  workspaces: Workspaces;
}

interface Assignment {
  ref: TaskRef;
  agent: string;
  project: Project;
  /** The session to go on with. */
  resume?: string | undefined;
  onOver: () => void;
}

const nextStatus = {
  finished: 'done',
  paused: 'todo',
  interrupted: 'todo',
  asked: 'needs_you',
  failed: 'needs_you',
} as const;

/** Saves how an agent stopped and puts its task in the column that fits. */
export function recordStop(
  { bus, board }: Pick<RunDependencies, 'bus' | 'board'>,
  ref: TaskRef,
  stop: AgentStop,
): void {
  const { projectId, taskId } = ref;
  bus.record({ type: 'agent.stopped', version: 1, projectId, payload: { taskId, stop } });
  board.move(ref, nextStatus[stop.reason]);
}

/** One agent working on one task, from its start until it stops for any reason. */
export class AgentRun {
  readonly #dependencies: RunDependencies;
  readonly #assignment: Assignment;
  #folder = '';
  #session: AgentSession | undefined;
  #hasStarted = false;
  #lastText = '';
  #summary = '';
  readonly #abort = new AbortController();

  constructor(dependencies: RunDependencies, assignment: Assignment) {
    this.#dependencies = dependencies;
    this.#assignment = assignment;
  }

  get projectId(): string {
    return this.#assignment.ref.projectId;
  }

  get agent(): string {
    return this.#assignment.agent;
  }

  get #isOver(): boolean {
    return this.#abort.signal.aborted;
  }

  async start(message: string | undefined): Promise<void> {
    const { board, provider, workspaces } = this.#dependencies;
    const { ref, agent, project, resume, onOver } = this.#assignment;
    try {
      this.#folder = await workspaces.prepare(project.folder, ref.taskId);
      // Someone may have pressed Stop all in the meantime.
      if (this.#isOver) return;
      board.move(ref, 'running');
      this.#record({ type: 'agent.assigned', payload: { taskId: ref.taskId, agent } });
      this.#session = provider.open({
        folder: this.#folder,
        instructions: writeInstructions(agent, project),
        model: MODEL,
        ...(resume && { resume }),
        builtInTools: fileTools,
        appTools: [...this.#createTools(), ...this.#createActionTools()],
        checkTool: (request) => Promise.resolve(checkFileTool(this.#folder, request)),
        onEvent: this.#handle,
      });
      const first = resume ? continueMessage : writeFirstMessage(board.get(ref));
      this.#session.send(message ?? first);
    } finally {
      if (!this.#session) onOver();
    }
  }

  /** Ends the process first, so the same task can never run twice. */
  async stop(stop: AgentStop): Promise<void> {
    if (this.#isOver) return;
    this.#abort.abort();
    // Still preparing: `start` sees it and gives up before anything runs.
    if (!this.#session) return;
    this.#dependencies.broker.cancel(this.#assignment.ref);
    await this.#session.stop();
    const saved = stop.reason === 'finished' ? await this.#saveWork(stop) : stop;
    this.#assignment.onOver();
    recordStop(this.#dependencies, this.#assignment.ref, saved);
  }

  /** Ends the process without saving anything. The next start of the app recovers the task. */
  abandon(): void {
    this.#abort.abort();
    void this.#session?.stop();
  }

  readonly #handle = (event: AgentEvent): void => {
    const { taskId } = this.#assignment.ref;
    switch (event.type) {
      case 'started':
        this.#hasStarted = true;
        this.#record({
          type: 'agent.session_started',
          payload: { taskId, sessionId: event.sessionId },
        });
        break;
      case 'said':
        this.#lastText = event.text;
        this.#record({ type: 'agent.said', payload: { taskId, text: event.text } });
        break;
      case 'used_tool': {
        const { tool, detail } = event;
        this.#record({ type: 'agent.used_tool', payload: { taskId, tool, detail } });
        break;
      }
      case 'turn_ended':
        this.#record({ type: 'agent.cost', payload: { taskId, costUsd: event.costUsd } });
        this.#endTurn();
        break;
      case 'failed':
        this.#stopLater({
          reason: 'failed',
          failure: this.#explain(event.reason),
          detail: event.detail,
        });
        break;
    }
  };

  /** An agent that ends its turn has either finished or needs an answer. */
  #endTurn(): void {
    this.#stopLater(
      this.#summary
        ? { reason: 'finished', detail: this.#summary }
        : { reason: 'asked', detail: this.#lastText },
    );
  }

  /** A session that cannot be resumed ends before it starts. */
  #explain(failure: AgentFailure): AgentFailure {
    const isLost = this.#assignment.resume !== undefined && !this.#hasStarted;
    return isLost && failure === 'stopped_unexpectedly' ? 'history_missing' : failure;
  }

  #stopLater(stop: AgentStop): void {
    this.stop(stop).catch((error: unknown) => {
      console.error('The end of an agent could not be saved.', error);
    });
  }

  async #saveWork(stop: AgentStop): Promise<AgentStop> {
    const { board, workspaces } = this.#dependencies;
    try {
      await workspaces.save(this.#folder, board.get(this.#assignment.ref).title);
      return stop;
    } catch (error) {
      const branch = branchOf(this.#assignment.ref.taskId);
      const detail = `The work could not be committed to ${branch}. ${String(error)}`;
      return { reason: 'failed', failure: 'stopped_unexpectedly', detail };
    }
  }

  #createTools() {
    const { projectId, taskId } = this.#assignment.ref;
    return createTaskTools({
      progress: (done, total) => {
        this.#record({ type: 'agent.progressed', payload: { taskId, done, total } });
      },
      problem: (title, description) => {
        this.#dependencies.board.add(projectId, {
          title,
          description,
          status: 'issue',
          priority: 'medium',
          source: { kind: 'local', by: this.agent },
        });
      },
      finish: (summary) => {
        this.#summary = summary;
      },
    });
  }

  #createActionTools() {
    const { broker, board, workspaces } = this.#dependencies;
    const { ref } = this.#assignment;
    return createActionTools({
      folder: this.#folder,
      branch: branchOf(ref.taskId),
      save: () => workspaces.save(this.#folder, board.get(ref).title),
      request: (action) =>
        broker.request({ ref, agent: this.agent, signal: this.#abort.signal }, action),
    });
  }

  #record(event: AgentRecord): void {
    this.#dependencies.bus.record({ ...event, version: 1, projectId: this.projectId });
  }
}

type WithoutOrigin<Event> = Event extends unknown ? Omit<Event, 'version' | 'projectId'> : never;
type AgentRecord = WithoutOrigin<Extract<NewEvent, { type: `agent.${string}` }>>;
