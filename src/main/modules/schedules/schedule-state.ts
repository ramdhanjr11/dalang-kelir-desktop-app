import type { AppEvent } from '../../../shared/events';
import type { UnreadableEvent } from '../../platform/event-log';
import type { Plan, WaitReason } from '../../../shared/schedule';

export interface Wait {
  reason: WaitReason;
  dueAt: string;
  taskId?: string;
}

export interface SavedSchedule {
  id: string;
  projectId: string;
  plan: Plan;
  /** Only times after this one count. */
  since: Date;
  waiting?: Omit<Wait, 'taskId'> | undefined;
  /** The task that a repeating schedule made last. */
  lastTaskId?: string | undefined;
}

/** The schedules of every project, built from the event log. */
export class ScheduleState {
  readonly #schedules = new Map<string, SavedSchedule>();

  list(): SavedSchedule[] {
    return [...this.#schedules.values()];
  }

  get(id: string): SavedSchedule | undefined {
    return this.#schedules.get(id);
  }

  reset(): void {
    this.#schedules.clear();
  }

  readonly apply = ({ type, projectId, createdAt, payload }: AppEvent): void => {
    switch (type) {
      case 'schedule.added': {
        const { scheduleId: id, plan } = payload;
        this.#schedules.set(id, { id, projectId, plan, since: new Date(createdAt) });
        break;
      }
      case 'schedule.waited': {
        const { scheduleId, reason, dueAt, taskId } = payload;
        this.#change(scheduleId, {
          waiting: { reason, dueAt },
          ...(taskId && { lastTaskId: taskId }),
        });
        break;
      }
      case 'schedule.handled': {
        const { scheduleId, taskId } = payload;
        if (this.get(scheduleId)?.plan.kind !== 'repeat') this.#schedules.delete(scheduleId);
        this.#change(scheduleId, {
          since: new Date(createdAt),
          waiting: undefined,
          ...(taskId && { lastTaskId: taskId }),
        });
        break;
      }
      case 'schedule.removed':
        this.#schedules.delete(payload.scheduleId);
        break;
      default:
        break;
    }
  };

  /** It may have removed any of them, so none of the project starts without the user. */
  readonly skip = ({ type, projectId, createdAt: dueAt }: UnreadableEvent): void => {
    if (!type.startsWith('schedule.')) return;
    for (const { id } of this.list().filter((one) => one.projectId === projectId))
      this.#change(id, { waiting: { reason: 'held', dueAt } });
  };

  #change(id: string, change: Partial<SavedSchedule>): void {
    const schedule = this.get(id);
    if (schedule) this.#schedules.set(id, { ...schedule, ...change });
  }
}
