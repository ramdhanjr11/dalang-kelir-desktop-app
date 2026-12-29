import type { AgentFailure, AgentStop } from '../../../../shared/agent';
import type { Project } from '../../../../shared/board';
import type { AgentRule } from '../../../../shared/rules';
import type { EventBus } from '../../../platform/event-bus';
import type { BoardService, TaskRef } from '../../board';
import type { Broker } from '../../vault';
import { createActionTools } from '../tools/action-tools';
import type { AgentEvent, AgentProvider, AgentSession } from '../agent-provider';
import { checkFileTool, fileTools } from '../file-policy';
import type { Handover } from './handover';
import { continueMessage, writeEdit, writeInstructions } from '../instructions';
import { recordStop, type AgentRecord } from './record-stop';
import type { ServiceOptions } from '../tools/prepare-service';
import { saveWork } from './save-work';
import { createTaskTools } from '../tools/task-tools';
import { branchOf, type Workspaces } from '../git/workspaces.adapter';

export interface RunDependencies extends Pick<ServiceOptions, 'accounts' | 'services'> {
  bus: EventBus;
  board: BoardService;
  broker: Broker;
  provider: AgentProvider;
  workspaces: Workspaces;
  handover: Handover;
}

interface Assignment {
  ref: TaskRef;
  agent: AgentRule;
  /** What it may spend this time. */
  budgetUsd?: number | undefined;
  project: Project;
  /** The session to go on with. */
  resume?: string | undefined;
  onOver: () => void;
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
  #question = '';
  readonly #abort = new AbortController();

  constructor(dependencies: RunDependencies, assignment: Assignment) {
    this.#dependencies = dependencies;
    this.#assignment = assignment;
  }

  get projectId(): string {
    return this.#assignment.ref.projectId;
  }

  get agent(): string {
    return this.#assignment.agent.name;
  }

  get #isOver(): boolean {
    return this.#abort.signal.aborted;
  }

  async start(message: string | undefined): Promise<void> {
    const { board, provider, workspaces, handover } = this.#dependencies;
    const { ref, agent, budgetUsd, project, resume, onOver } = this.#assignment;
    const { name, model } = agent;
    try {
      const { waitsFor } = board.get(ref);
      this.#folder = await workspaces.prepare(project.folder, ref.taskId, waitsFor);
      const known = resume ? writeEdit(board.get(ref)) : await handover.write(ref);
      // Someone may have pressed Stop all in the meantime.
      if (this.#isOver) return;
      board.move(ref, 'running');
      this.#record({ type: 'agent.assigned', payload: { taskId: ref.taskId, agent: name } });
      const chosen = { taskId: ref.taskId, model };
      this.#record({ type: 'agent.model_chosen', payload: chosen });
      this.#session = provider.open({
        folder: this.#folder,
        instructions: writeInstructions(agent, project),
        model,
        ...(budgetUsd !== undefined && { budgetUsd }),
        ...(resume && { resume }),
        builtInTools: fileTools,
        appTools: [...this.#createTools(), ...this.#createActionTools()],
        checkTool: (request) => Promise.resolve(checkFileTool(this.#folder, request)),
        onEvent: this.#handle,
      });
      if (message)
        this.#record({ type: 'agent.told', payload: { taskId: ref.taskId, text: message } });
      this.#session.send([known, message].filter(Boolean).join('\n\n') || continueMessage);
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
    const saved =
      stop.reason === 'finished'
        ? await saveWork(this.#dependencies, {
            ref: this.#assignment.ref,
            folder: this.#folder,
            stop,
          })
        : stop;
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
        this.#fail(event.reason, event.detail);
        break;
      default:
        // The rest is only for a chat.
        break;
    }
  };

  /** An agent that ends its turn has either finished or needs an answer. */
  #endTurn(): void {
    this.#stopLater(
      this.#summary
        ? { reason: 'finished', detail: this.#summary }
        : { reason: 'asked', detail: this.#question || this.#lastText },
    );
  }

  /** A session that cannot be resumed ends before it starts. */
  #fail(reason: AgentFailure, detail: string): void {
    const isLost = this.#assignment.resume !== undefined && !this.#hasStarted;
    const failure = isLost && reason === 'stopped_unexpectedly' ? 'history_missing' : reason;
    this.#stopLater({ reason: 'failed', failure, detail });
  }

  #stopLater(stop: AgentStop): void {
    this.stop(stop).catch((error: unknown) => {
      console.error('The end of an agent could not be saved.', error);
    });
  }

  #createTools() {
    const { projectId, taskId } = this.#assignment.ref;
    return createTaskTools({
      plan: (steps) => {
        this.#record({ type: 'agent.planned', payload: { taskId, steps } });
      },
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
      ask: (question, options) => {
        this.#question = question;
        if (options.length > 0) this.#record({ type: 'agent.asked', payload: { taskId, options } });
      },
      finish: ({ summary, did, result }) => {
        this.#summary = summary;
        this.#record({ type: 'agent.reported', payload: { taskId, did, result } });
      },
    });
  }

  #createActionTools() {
    const { broker, board, workspaces } = this.#dependencies;
    const { ref } = this.#assignment;
    return createActionTools({
      ...this.#dependencies,
      projectId: this.projectId,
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
