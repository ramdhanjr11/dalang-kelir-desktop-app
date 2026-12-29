import { dayOf } from '../../../shared/day';
import type { AppEvent } from '../../../shared/events';
import type { EventBus } from '../../platform/event-bus';

/** What was spent in every project on every day, in dollars. */
export class Spending {
  readonly #days = new Map<string, number>();
  /** The last total that each open session reported. */
  readonly #totals = new Map<string, number>();

  constructor(bus: EventBus) {
    bus.follow({
      apply: this.#apply,
      reset: () => {
        this.#days.clear();
        this.#totals.clear();
      },
    });
  }

  read(projectId: string, day = dayOf(new Date())): number {
    return this.#days.get(`${projectId} ${day}`) ?? 0;
  }

  readonly #apply = ({ type, projectId, createdAt, payload }: AppEvent): void => {
    const day = `${projectId} ${dayOf(createdAt)}`;
    switch (type) {
      case 'agent.assigned':
        this.#totals.delete(payload.taskId);
        break;
      case 'agent.cost':
        this.#add(day, payload.taskId, payload.costUsd);
        break;
      case 'chat.model_chosen':
        this.#totals.delete(projectId);
        break;
      case 'chat.turn_ended':
        this.#add(day, projectId, payload.costUsd);
        break;
      case 'report.written':
        this.#days.set(day, (this.#days.get(day) ?? 0) + payload.costUsd);
        break;
      default:
        break;
    }
  };

  /** Sessions report a total, so only what is new counts. */
  #add(day: string, session: string, total: number): void {
    const before = this.#totals.get(session) ?? 0;
    const added = total >= before ? total - before : total;
    this.#totals.set(session, Math.max(total, before));
    this.#days.set(day, (this.#days.get(day) ?? 0) + added);
  }
}
