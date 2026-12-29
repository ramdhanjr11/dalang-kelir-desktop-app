import type { AgentStop } from '../../../../shared/agent';
import { Refusal } from '../../../refusal';
import type { TaskRef } from '../../board';
import type { ProjectService } from '../../projects';
import type { RulesService, Spending } from '../../rules';
import { AgentRun, type RunDependencies } from './agent-run';
import { chooseAgent, findBudget } from './choose-agent';
import { recordStop } from './record-stop';
import { SessionHistory } from './session-history';

export interface SupervisorDependencies extends RunDependencies {
  projects: ProjectService;
  rules: RulesService;
  spending: Spending;
}

const paused: AgentStop = { reason: 'paused', detail: '' };

/** Starts, limits and stops agents. Every agent has its own process and its own folder. */
export class Supervisor {
  readonly #runs = new Map<string, AgentRun>();
  readonly #history = new SessionHistory();
  readonly #dependencies: SupervisorDependencies;

  constructor(dependencies: SupervisorDependencies) {
    this.#dependencies = dependencies;
    dependencies.bus.follow(this.#history);
  }

  /** Whether an agent would be cut off if the app closed now. */
  get isWorking(): boolean {
    return this.#runs.size > 0;
  }

  isBusy(projectId: string): boolean {
    return [...this.#runs.values()].some((run) => run.projectId === projectId);
  }

  /** Puts tasks back in Todo whose agent was gone when the app closed or crashed. */
  recoverAll(): void {
    const { projects } = this.#dependencies;
    for (const { id } of projects.list()) if (projects.canRun(id)) this.recover(id);
  }

  /** The same for one project, for example one that was taken from another computer. */
  recover(projectId: string): void {
    const { board, broker } = this.#dependencies;
    const left = board
      .read(projectId)
      .tasks.filter(({ status, pendingAction }) => status === 'running' || pendingAction)
      .filter(({ id }) => !this.#runs.has(id));
    for (const { id: taskId } of left) {
      broker.cancel({ projectId, taskId });
      const stop: AgentStop = { reason: 'interrupted', detail: '' };
      recordStop(this.#dependencies, { projectId, taskId }, stop);
    }
  }

  /** Ends the agents of projects that another computer has taken. It has its own by now. */
  abandonMoved(): void {
    this.#runs.forEach((run, taskId) => {
      if (this.#dependencies.projects.findHome(run.projectId).isHere) return;
      run.abandon();
      this.#runs.delete(taskId);
    });
  }

  /** Starts an agent on a task, or lets the earlier one go on, with an answer if there is one. */
  async start(ref: TaskRef, message?: string, wantedAgent?: string): Promise<void> {
    const { board, projects, spending } = this.#dependencies;
    const rules = this.#dependencies.rules.read(ref.projectId);
    const project = projects.get(ref.projectId);
    projects.checkCanRun(ref.projectId);
    board.checkMove(ref, 'running');
    if (this.#runs.has(ref.taskId)) throw new Refusal('not_allowed');
    const others = [...this.#runs.values()].filter(({ projectId }) => projectId === ref.projectId);
    if (others.length >= rules.agentLimit) throw new Refusal('limit_reached');

    const agent = chooseAgent(rules, {
      taken: new Set(others.map((run) => run.agent)),
      preferred: [wantedAgent, board.get(ref).agent],
    });
    const run = new AgentRun(this.#dependencies, {
      ref,
      project,
      agent: { ...agent, model: this.#history.findModel(ref.taskId) ?? agent.model },
      budgetUsd: findBudget(rules, agent, spending.read(ref.projectId)),
      resume: this.#history.find(ref.taskId),
      onOver: () => this.#runs.delete(ref.taskId),
    });
    this.#runs.set(ref.taskId, run);
    await run.start(message);
  }

  /** The folder of a task that has an agent, for a user who wants to take over. */
  prepareFolder(ref: TaskRef): Promise<string> {
    const { board, projects, workspaces } = this.#dependencies;
    projects.checkHere(ref.projectId);
    if (!board.get(ref).agent) throw new Refusal('not_allowed');
    return workspaces.prepare(projects.get(ref.projectId).folder, ref.taskId);
  }

  async pause(ref: TaskRef): Promise<void> {
    const run = this.#runs.get(ref.taskId);
    if (run?.projectId !== ref.projectId) throw new Refusal('not_allowed');
    await run.stop(paused);
  }

  /** Goes on with the same work in a new session, with this model and the account in use now. */
  async handOver(ref: TaskRef, model: string): Promise<void> {
    const { board, bus, handover, projects } = this.#dependencies;
    projects.checkCanRun(ref.projectId);
    if (!board.get(ref).agent) throw new Refusal('not_allowed');
    if (this.#runs.has(ref.taskId)) await this.pause(ref);
    board.checkMove(ref, 'running');
    const { projectId, taskId } = ref;
    const payload = { taskId, model, summary: await handover.write(ref) };
    bus.record({ type: 'agent.handed_over', version: 1, projectId, payload });
    await this.start(ref);
  }

  async stopProject(projectId: string): Promise<void> {
    const runs = [...this.#runs.values()].filter((run) => run.projectId === projectId);
    await Promise.all(runs.map((run) => run.stop(paused)));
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
