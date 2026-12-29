import { randomUUID } from 'node:crypto';
import { doesPass, waitReasonSchema, type Plan, type Schedule } from '../../../shared/schedule';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import type { Supervisor } from '../agents';
import type { BoardService } from '../board';
import type { ProjectService } from '../projects';
import { findLastTime, findNextTime } from './due-times';
import { ScheduleState, type SavedSchedule, type Wait } from './schedule-state';

/** Later than this, for example after the computer slept, a schedule counts as missed. */
const LATEST = 10 * 60_000;

interface ScheduleDependencies {
  bus: EventBus;
  board: BoardService;
  projects: Pick<ProjectService, 'canRun' | 'checkCanRun'>;
  supervisor: Pick<Supervisor, 'start'>;
}

/** Starts tasks at their time. It asks first when the time passed while the app was closed. */
export class Schedules {
  readonly #state = new ScheduleState();
  readonly #starting = new Set<string>();
  readonly #dependencies: ScheduleDependencies;

  constructor(dependencies: ScheduleDependencies) {
    this.#dependencies = dependencies;
    dependencies.bus.follow(this.#state);
  }

  read(projectId: string): Schedule[] {
    return this.#listOf(projectId).map((schedule) => this.#describe(schedule));
  }

  /** How many schedules do nothing until the user decides. */
  countWaiting(projectId: string): number {
    return this.#listOf(projectId).filter(
      ({ waiting }) => waiting !== undefined && !doesPass(waiting.reason),
    ).length;
  }

  add(projectId: string, plan: Plan): void {
    if (plan.kind !== 'repeat') {
      const task = this.#dependencies.board.get({ projectId, taskId: plan.taskId });
      if (task.status !== 'todo') throw new Refusal('not_allowed');
    }
    if (plan.kind === 'after') {
      this.#dependencies.board.get({ projectId, taskId: plan.afterTaskId });
      if (plan.afterTaskId === plan.taskId) throw new Refusal('not_allowed');
    }
    const payload = { scheduleId: randomUUID(), plan };
    this.#dependencies.bus.record({ type: 'schedule.added', version: 1, projectId, payload });
  }

  remove(projectId: string, id: string): void {
    this.#get(projectId, id);
    const payload = { scheduleId: id };
    this.#dependencies.bus.record({ type: 'schedule.removed', version: 1, projectId, payload });
  }

  /** The user lets a waiting schedule start its task now. */
  async approve(projectId: string, id: string): Promise<void> {
    this.#dependencies.projects.checkCanRun(projectId);
    const schedule = this.#get(projectId, id);
    if (!schedule.waiting) throw new Refusal('not_found');
    await this.#start(schedule, schedule.waiting.dueAt);
  }

  /** The user lets this one time pass. */
  skip(projectId: string, id: string): void {
    const schedule = this.#get(projectId, id);
    if (!schedule.waiting) throw new Refusal('not_found');
    this.#finish(schedule);
  }

  /** For the start of the app: whatever came due before needs approval. */
  recover(): void {
    for (const schedule of this.#listHere()) {
      const { waiting } = schedule;
      const dueAt = waiting?.dueAt ?? this.#findDue(schedule)?.toISOString();
      if (dueAt && (!waiting || doesPass(waiting.reason)))
        this.#wait(schedule, { reason: 'missed', dueAt });
    }
  }

  /** For Stop all: nothing that was about to start may start by itself. */
  hold(): void {
    for (const schedule of this.#listHere()) {
      const { waiting } = schedule;
      if (waiting && doesPass(waiting.reason))
        this.#wait(schedule, { reason: 'held', dueAt: waiting.dueAt });
    }
  }

  /** Starts what is due now. Call it regularly. */
  async check(): Promise<void> {
    // One by one, so two schedules cannot take the same last place for an agent.
    for (const { id } of this.#listHere()) {
      const schedule = this.#state.get(id);
      if (!schedule) continue;
      const { waiting } = schedule;
      if (waiting) {
        if (doesPass(waiting.reason)) await this.#start(schedule, waiting.dueAt);
        continue;
      }
      if (this.#isLeftAlone(schedule)) {
        this.#wait(schedule, { reason: 'other_removed', dueAt: new Date().toISOString() });
        continue;
      }
      const due = this.#findDue(schedule);
      if (!due) continue;
      if (Date.now() - due.getTime() > LATEST)
        this.#wait(schedule, { reason: 'missed', dueAt: due.toISOString() });
      else await this.#start(schedule, due.toISOString());
    }
  }

  /** Every computer sees all schedules, but only one may act on each. */
  #listHere(): SavedSchedule[] {
    const { projects } = this.#dependencies;
    return this.#list().filter(({ projectId }) => projects.canRun(projectId));
  }

  /** Without those of a removed task. They come back when the task does. */
  #list(): SavedSchedule[] {
    const { board } = this.#dependencies;
    const isRemoved = ({ projectId, plan }: SavedSchedule) =>
      plan.kind !== 'repeat' && board.isRemoved({ projectId, taskId: plan.taskId });
    return this.#state.list().filter((schedule) => !isRemoved(schedule));
  }

  #listOf(projectId: string): SavedSchedule[] {
    return this.#list().filter((schedule) => schedule.projectId === projectId);
  }

  #get(projectId: string, id: string): SavedSchedule {
    const schedule = this.#state.get(id);
    if (schedule?.projectId !== projectId) throw new Refusal('not_found');
    return schedule;
  }

  /** What it should start after will never be done. */
  #isLeftAlone({ projectId, plan }: SavedSchedule): boolean {
    const { board } = this.#dependencies;
    return plan.kind === 'after' && board.isRemoved({ projectId, taskId: plan.afterTaskId });
  }

  #findDue(schedule: SavedSchedule): Date | undefined {
    const { projectId, plan, since } = schedule;
    if (this.#isLeftAlone(schedule)) return undefined;
    const now = new Date();
    if (plan.kind === 'repeat') return findLastTime(plan, since, now);
    if (plan.kind === 'once') return new Date(plan.at) <= now ? new Date(plan.at) : undefined;
    const { status } = this.#dependencies.board.get({ projectId, taskId: plan.afterTaskId });
    return status === 'done' ? now : undefined;
  }

  async #start(schedule: SavedSchedule, dueAt: string): Promise<void> {
    const { board, supervisor } = this.#dependencies;
    const { id, projectId } = schedule;
    if (this.#starting.has(id)) return;
    this.#starting.add(id);
    const taskId = this.#findTask(schedule);
    const ref = { projectId, taskId };
    try {
      const { status } = board.get(ref);
      if (status === 'todo' || status === 'issue') {
        await supervisor.start(ref);
      } else if (schedule.plan.kind === 'repeat') {
        this.#wait(schedule, { reason: 'still_busy', dueAt, taskId });
        return;
      }
      this.#finish(schedule, taskId);
    } catch (error) {
      const known = waitReasonSchema.safeParse(error instanceof Refusal ? error.reason : '');
      if (!known.success) console.error('A schedule could not start its task.', error);
      this.#wait(schedule, { reason: known.data ?? 'failed', dueAt, taskId });
    } finally {
      this.#starting.delete(id);
    }
  }

  /** A repeating schedule makes a new task, unless the last one is not done yet. */
  #findTask({ projectId, plan, lastTaskId }: SavedSchedule): string {
    if (plan.kind !== 'repeat') return plan.taskId;
    const { board } = this.#dependencies;
    if (lastTaskId) {
      const last = { projectId, taskId: lastTaskId };
      if (!board.isRemoved(last) && board.get(last).status !== 'done') return lastTaskId;
    }
    return board.add(projectId, {
      title: plan.title,
      description: plan.description,
      status: 'todo',
      priority: 'medium',
      source: { kind: 'local', by: 'Dalang' },
    });
  }

  #finish({ id, projectId }: SavedSchedule, taskId?: string): void {
    const payload = { scheduleId: id, ...(taskId && { taskId }) };
    this.#dependencies.bus.record({ type: 'schedule.handled', version: 1, projectId, payload });
  }

  #wait({ id, projectId }: SavedSchedule, wait: Wait): void {
    if (this.#state.get(id)?.waiting?.reason === wait.reason) return;
    const payload = { scheduleId: id, ...wait };
    this.#dependencies.bus.record({ type: 'schedule.waited', version: 1, projectId, payload });
  }

  #describe({ id, projectId, plan, waiting }: SavedSchedule): Schedule {
    const { findTitle } = this.#dependencies.board;
    const titleOf = (taskId: string) => findTitle({ projectId, taskId }) ?? '?';
    const nextAt =
      plan.kind === 'repeat' ? findNextTime(plan, new Date())?.toISOString() : undefined;
    return {
      id,
      plan,
      title: plan.kind === 'repeat' ? plan.title : titleOf(plan.taskId),
      ...(plan.kind === 'after' && { afterTitle: titleOf(plan.afterTaskId) }),
      ...(plan.kind === 'once' && { nextAt: plan.at }),
      ...(nextAt && { nextAt }),
      ...(waiting && { waiting }),
    };
  }
}
