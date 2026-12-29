import type { AppEvent } from '../../../../shared/events';
import { CostMeter } from '../../rules';
import { loggedEvents, type LogEntry, type WorkRecord } from '../../../../shared/work';

const SHOWN = 500;

const isLogged = (event: AppEvent): event is LogEntry =>
  loggedEvents.some((type) => type === event.type);

/** What happened on every task, for the screen of its agent. */
export class WorkHistory {
  readonly #tasks = new Map<string, WorkRecord>();
  readonly #meter = new CostMeter();

  read(taskId: string): WorkRecord {
    return this.#of(taskId);
  }

  reset(): void {
    this.#tasks.clear();
    this.#meter.reset();
  }

  readonly apply = (event: AppEvent): void => {
    if (isLogged(event)) this.#addToLog(event);
    const { type, payload } = event;
    switch (type) {
      case 'agent.assigned':
        this.#of(payload.taskId).startedAt = event.createdAt;
        this.#meter.assign(payload.taskId);
        break;
      case 'agent.session_started':
        this.#meter.begin(payload.taskId, payload.sessionId);
        break;
      case 'agent.model_chosen':
        this.#of(payload.taskId).model = payload.model;
        break;
      case 'agent.planned':
        this.#of(payload.taskId).plan = payload.steps;
        break;
      case 'agent.cost': {
        const { taskId, costUsd } = payload;
        const record = this.#of(taskId);
        record.costUsd = (record.costUsd ?? 0) + this.#meter.add(taskId, costUsd);
        break;
      }
      default:
        break;
    }
  };

  #of(taskId: string): WorkRecord {
    const found = this.#tasks.get(taskId) ?? { plan: [], log: [], isLogCut: false };
    this.#tasks.set(taskId, found);
    return found;
  }

  #addToLog(entry: LogEntry): void {
    const record = this.#of(entry.payload.taskId);
    record.log.push(entry);
    if (record.log.length <= SHOWN) return;
    record.log.shift();
    record.isLogCut = true;
  }
}
