import type { FinishedTask, Task } from '../../../shared/board';
import type { TaskWords } from '../../../shared/edit-requests';
import type { AppEvent } from '../../../shared/events';
import { Refusal } from '../../refusal';

export interface PlacedTask extends Task {
  position: number;
  finishedAt?: string;
  isAdded?: boolean;
  /** Kept, so the history still has its title and it can come back. */
  isRemoved?: boolean;
}

export interface TaskRef {
  projectId: string;
  taskId: string;
}

/** The tasks of every project, built from the event log. */
export class BoardState {
  readonly #projects = new Map<string, Map<string, PlacedTask>>();

  tasksOf(projectId: string): PlacedTask[] {
    const tasks = this.#projects.get(projectId)?.values() ?? [];
    const shown = [...tasks].filter(({ isRemoved }) => !isRemoved);
    return shown.sort((one, other) => one.position - other.position);
  }

  read(projectId: string): { doneCount: number; tasks: Task[] } {
    const all = this.tasksOf(projectId);
    const tasks = all.filter((task) => task.status !== 'done');
    return { doneCount: all.length - tasks.length, tasks };
  }

  /** The newest first. */
  readFinished(projectId: string): FinishedTask[] {
    return this.tasksOf(projectId)
      .flatMap(({ id, title, agent, status, finishedAt = '', isAdded }) =>
        status === 'done' ? [{ id, title, agent, finishedAt, isAdded }] : [],
      )
      .sort((one, other) => other.finishedAt.localeCompare(one.finishedAt));
  }

  find({ projectId, taskId }: TaskRef): PlacedTask | undefined {
    return this.#projects.get(projectId)?.get(taskId);
  }

  get(ref: TaskRef): PlacedTask {
    const task = this.find(ref);
    if (!task) throw new Refusal('not_found');
    return task;
  }

  isWaiting({ projectId, taskId }: TaskRef): boolean {
    const { waitsFor } = this.get({ projectId, taskId });
    if (waitsFor === undefined) return false;
    const blocker = this.find({ projectId, taskId: waitsFor });
    return blocker !== undefined && !blocker.isRemoved && blocker.status !== 'done';
  }

  /** The task directly above or below in the same column. */
  findNeighbour(ref: TaskRef, direction: 'up' | 'down'): PlacedTask | undefined {
    const { status } = this.get(ref);
    const column = this.tasksOf(ref.projectId).filter((task) => task.status === status);
    const index = column.findIndex(({ id }) => id === ref.taskId);
    return column[direction === 'up' ? index - 1 : index + 1];
  }

  reset(): void {
    this.#projects.clear();
  }

  readonly apply = (event: AppEvent): void => {
    const { type, projectId, payload } = event;
    switch (type) {
      case 'task.added': {
        const { taskId, waitsFor, ...rest } = payload;
        // Two computers can get the same issue at once.
        if (this.find({ projectId, taskId })) break;
        const position = (this.tasksOf(projectId).at(-1)?.position ?? 0) + 1;
        const task = { ...rest, id: taskId, position, ...(waitsFor && { waitsFor }) };
        const tasks = this.#projects.get(projectId) ?? new Map<string, PlacedTask>();
        this.#projects.set(projectId, tasks.set(taskId, task));
        break;
      }
      case 'task.moved':
        // Another computer may have moved it before. Then this one came too late.
        if (this.find({ projectId, taskId: payload.taskId })?.status === payload.from) {
          this.#change(projectId, payload.taskId, {
            status: payload.to,
            ...(payload.to === 'done' && { finishedAt: event.createdAt }),
          });
        }
        break;
      case 'task.prioritized':
        this.#change(projectId, payload.taskId, { priority: payload.priority });
        break;
      case 'task.placed':
        this.#change(projectId, payload.taskId, { position: payload.position });
        break;
      case 'task.edited':
        this.#edit(projectId, payload);
        break;
      case 'task.removed':
      case 'task.restored':
        this.#change(projectId, payload.taskId, { isRemoved: type === 'task.removed' });
        break;
      default:
        this.#applyWork(event);
        break;
    }
  };

  #edit(projectId: string, { taskId, ...words }: TaskWords & { taskId: string }): void {
    const { agent } = this.find({ projectId, taskId }) ?? {};
    this.#change(projectId, taskId, { ...words, isEdited: agent !== undefined });
  }

  /** What agents do on a task. */
  #applyWork({ type, projectId, payload }: AppEvent): void {
    switch (type) {
      case 'agent.assigned':
        this.#change(projectId, payload.taskId, {
          agent: payload.agent,
          stop: undefined,
          isEdited: false,
          options: undefined,
        });
        break;
      case 'agent.asked':
        this.#change(projectId, payload.taskId, { options: payload.options });
        break;
      case 'agent.progressed':
        this.#change(projectId, payload.taskId, {
          steps: { done: Math.min(payload.done, payload.total), total: payload.total },
        });
        break;
      case 'agent.stopped':
        this.#change(projectId, payload.taskId, { stop: payload.stop });
        break;
      case 'work.added':
        this.#change(projectId, payload.taskId, { isAdded: true });
        break;
      case 'action.requested':
        this.#change(projectId, payload.taskId, { pendingAction: payload.action });
        break;
      case 'action.decided':
        this.#change(projectId, payload.taskId, { pendingAction: undefined });
        break;
      default:
        break;
    }
  }

  #change(projectId: string, taskId: string, change: Partial<PlacedTask>): void {
    const task = this.find({ projectId, taskId });
    if (task) this.#projects.get(projectId)?.set(taskId, { ...task, ...change });
  }
}
