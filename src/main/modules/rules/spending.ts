import { dayOf } from '../../../shared/day';
import type { AppEvent } from '../../../shared/events';
import type { EventBus } from '../../platform/event-bus';
import { CostMeter } from './cost-meter';

/** What was spent in every project on every day, in dollars. */
export class Spending {
  readonly #days = new Map<string, number>();
  readonly #meter = new CostMeter();

  constructor(bus: EventBus) {
    bus.follow({
      apply: this.#apply,
      reset: () => {
        this.#days.clear();
        this.#meter.reset();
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
        this.#meter.assign(payload.taskId);
        break;
      case 'agent.session_started':
        this.#meter.begin(payload.taskId, payload.sessionId);
        break;
      case 'agent.cost':
        this.#add(day, this.#meter.add(payload.taskId, payload.costUsd));
        break;
      case 'chat.model_chosen':
        this.#meter.assign(projectId);
        break;
      case 'chat.session_started':
        this.#meter.begin(projectId, payload.sessionId);
        break;
      case 'chat.turn_ended':
        this.#add(day, this.#meter.add(projectId, payload.costUsd));
        break;
      case 'report.written':
        this.#add(day, payload.costUsd);
        break;
      default:
        break;
    }
  };

  #add(day: string, costUsd: number): void {
    this.#days.set(day, (this.#days.get(day) ?? 0) + costUsd);
  }
}
