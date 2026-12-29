import type { AppEvent } from '../../../../shared/events';
import { loggedEvents, type LogEntry, type WorkRecord } from '../../../../shared/work';

const SHOWN = 500;

interface TaskWork {
  record: WorkRecord;
  /** The cost of the sessions before the current one. */
  earlierCostUsd: number;
}

const isLogged = (event: AppEvent): event is LogEntry =>
  loggedEvents.some((type) => type === event.type);

/** What happened on every task, for the screen of its agent. */
export class WorkHistory {
  readonly #tasks = new Map<string, TaskWork>();

  read(taskId: string): WorkRecord {
    return this.#of(taskId).record;
  }

  reset(): void {
    this.#tasks.clear();
  }

  readonly apply = (event: AppEvent): void => {
    if (isLogged(event)) this.#addToLog(event);
    const { type, payload } = event;
    switch (type) {
      case 'agent.assigned': {
        const work = this.#of(payload.taskId);
        work.record.startedAt = event.createdAt;
        work.earlierCostUsd = work.record.costUsd ?? 0;
        break;
      }
      case 'agent.model_chosen':
        this.#of(payload.taskId).record.model = payload.model;
        break;
      case 'agent.planned':
        this.#of(payload.taskId).record.plan = payload.steps;
        break;
      case 'agent.cost': {
        const work = this.#of(payload.taskId);
        work.record.costUsd = work.earlierCostUsd + payload.costUsd;
        break;
      }
      default:
        break;
    }
  };

  #of(taskId: string): TaskWork {
    const found = this.#tasks.get(taskId) ?? {
      record: { plan: [], log: [], isLogCut: false },
      earlierCostUsd: 0,
    };
    this.#tasks.set(taskId, found);
    return found;
  }

  #addToLog(entry: LogEntry): void {
    const { record } = this.#of(entry.payload.taskId);
    record.log.push(entry);
    if (record.log.length <= SHOWN) return;
    record.log.shift();
    record.isLogCut = true;
  }
}
