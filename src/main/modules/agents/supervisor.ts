import type { AgentStop } from '../../../shared/agent';
import { Refusal } from '../../refusal';
import type { TaskRef } from '../board';
import type { ProjectService } from '../projects';
import { pickName } from './agent-names';
import { AgentRun, type RunDependencies } from './agent-run';
import { recordStop } from './record-stop';
import { SessionHistory } from './session-history';

// Becomes a rule per project in issue #16.
export const AGENT_LIMIT = 3;

export interface SupervisorDependencies extends RunDependencies {
  projects: ProjectService;
}

const paused: AgentStop = { reason: 'paused', detail: '' };

/** Starts, limits and stops agents. Every agent has its own process and its own folder. */
export class Supervisor {
  readonly #runs = new Map<string, AgentRun>();
  readonly #history = new SessionHistory();
  readonly #dependencies: SupervisorDependencies;

  constructor(dependencies: SupervisorDependencies) {
    this.#dependencies = dependencies;
    dependencies.bus.follow(this.#history.apply);
  }

  /** Puts tasks back in Todo whose agent was gone when the app closed or crashed. */
  recover(): void {
    const { board, broker, projects } = this.#dependencies;
    for (const { id: projectId } of projects.list()) {
      const left = board
        .read(projectId)
        .tasks.filter(({ status, pendingAction }) => status === 'running' || pendingAction);
      for (const { id: taskId } of left) {
        broker.cancel({ projectId, taskId });
        const stop: AgentStop = { reason: 'interrupted', detail: '' };
        recordStop(this.#dependencies, { projectId, taskId }, stop);
      }
    }
  }

  /** Starts an agent on a task, or lets the earlier one go on, with an answer if there is one. */
  async start(ref: TaskRef, message?: string): Promise<void> {
    const { board, projects } = this.#dependencies;
    const project = projects.get(ref.projectId);
    board.checkMove(ref, 'running');
    if (this.#runs.has(ref.taskId)) throw new Refusal('not_allowed');
    const others = [...this.#runs.values()].filter(({ projectId }) => projectId === ref.projectId);
    if (others.length >= AGENT_LIMIT) throw new Refusal('limit_reached');

    const taken = new Set(others.map(({ agent }) => agent));
    const earlier = board.get(ref).agent;
    const run = new AgentRun(this.#dependencies, {
      ref,
      project,
      agent: earlier && !taken.has(earlier) ? earlier : pickName(taken),
      resume: this.#history.find(ref.taskId),
      onOver: () => this.#runs.delete(ref.taskId),
    });
    this.#runs.set(ref.taskId, run);
    await run.start(message);
  }

  async pause(ref: TaskRef): Promise<void> {
    const run = this.#runs.get(ref.taskId);
    if (run?.projectId !== ref.projectId) throw new Refusal('not_allowed');
    await run.stop(paused);
  }

  async stopAll(): Promise<void> {
    await Promise.all([...this.#runs.values()].map((run) => run.stop(paused)));
  }

  /** For closing the app. */
  close(): void {
    this.#runs.forEach((run) => {
      run.abandon();
    });
  }
}
