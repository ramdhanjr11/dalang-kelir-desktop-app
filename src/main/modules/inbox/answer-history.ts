import { dayOf } from '../../../shared/day';
import type { AppEvent } from '../../../shared/events';
import type { Answered } from '../../../shared/inbox';
import { doesPass } from '../../../shared/schedule';

type About = { taskId: string } | { title: string };
export type SavedAnswer = Omit<Answered, 'title' | 'projectName'> & { projectId: string } & About;

/** Since when every task waits, and what was answered on the last day. */
export class AnswerHistory {
  readonly #since = new Map<string, string>();
  /** Tasks whose agent waits for an answer. */
  readonly #asking = new Set<string>();
  readonly #schedules = new Map<string, { about: About; needsYou: boolean }>();
  #answers: SavedAnswer[] = [];

  findSince(taskId: string): string | undefined {
    return this.#since.get(taskId);
  }

  list(day: string): SavedAnswer[] {
    return this.#answers.filter(({ at }) => dayOf(at) === day).reverse();
  }

  reset(): void {
    this.#since.clear();
    this.#asking.clear();
    this.#schedules.clear();
    this.#answers = [];
  }

  readonly apply = (event: AppEvent): void => {
    this.#applySchedule(event);
    const { type, payload } = event;
    switch (type) {
      case 'task.added':
        this.#since.set(payload.taskId, event.createdAt);
        break;
      case 'task.moved':
        this.#since.set(payload.taskId, event.createdAt);
        if (payload.from === 'issue') this.#add(event, payload, { answer: 'moved' });
        break;
      case 'agent.stopped':
        this.#asking.delete(payload.taskId);
        if (['asked', 'failed'].includes(payload.stop.reason)) this.#asking.add(payload.taskId);
        break;
      case 'agent.told':
        if (!this.#asking.delete(payload.taskId)) break;
        this.#add(event, payload, { answer: 'told', text: payload.text });
        break;
      case 'action.decided': {
        const { decision, by, message } = payload;
        if (by !== 'you' || (decision !== 'approved' && decision !== 'denied')) break;
        this.#add(event, payload, { answer: decision, ...(message && { text: message }) });
        break;
      }
      default:
        break;
    }
  };

  #applySchedule(event: AppEvent): void {
    const { type, payload } = event;
    if (type === 'schedule.added') {
      const { scheduleId, plan } = payload;
      const about = plan.kind === 'repeat' ? { title: plan.title } : { taskId: plan.taskId };
      this.#schedules.set(scheduleId, { about, needsYou: false });
    } else if (type === 'schedule.waited' || type === 'schedule.handled') {
      const schedule = this.#schedules.get(payload.scheduleId);
      if (!schedule) return;
      if (type === 'schedule.handled' && schedule.needsYou) {
        this.#add(event, schedule.about, { answer: payload.taskId ? 'started' : 'skipped' });
      }
      schedule.needsYou = type === 'schedule.waited' && !doesPass(payload.reason);
    }
  }

  #add(event: AppEvent, about: About, answer: Pick<Answered, 'answer' | 'text'>): void {
    const { id, projectId, createdAt: at } = event;
    const subject = 'taskId' in about ? { taskId: about.taskId } : { title: about.title };
    const today = this.#answers.filter((other) => dayOf(other.at) === dayOf(at));
    this.#answers = [...today, { id, projectId, at, ...subject, ...answer }];
  }
}
