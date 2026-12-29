import { reportStatuses, type ReportLine } from '../../../shared/report';
import type { EventBus } from '../../platform/event-bus';
import { ReportEdits } from './report-edits';
import type { DayFacts } from './report-instructions';
import { TaskDays } from './task-days';

const byStatus = (one: ReportLine, two: ReportLine) =>
  reportStatuses.indexOf(one.status) - reportStatuses.indexOf(two.status);

/** The lines of every day: what the tasks say, plus own work, without what was left out. */
export class ReportLines {
  readonly #tasks = new TaskDays();
  readonly #edits = new ReportEdits();

  constructor(bus: EventBus) {
    bus.follow(this.#tasks);
    bus.follow(this.#edits);
  }

  get firstDay(): string | undefined {
    return this.#tasks.firstDay;
  }

  list(projectId: string, day: string): { lines: ReportLine[]; leftOut: number } {
    const all = [...this.#edits.listOwnWork(projectId, day), ...this.#tasks.list(projectId, day)];
    const lines = all.filter(({ id }) => !this.#edits.isLeftOut(day, id)).sort(byStatus);
    return { lines, leftOut: all.length - lines.length };
  }

  /** What is known about the lines, for writing about the day. */
  listFacts(projectId: string, day: string): Pick<DayFacts, 'tasks' | 'ownWork'> {
    const { lines } = this.list(projectId, day);
    const own = new Set(this.#edits.listOwnWork(projectId, day).map(({ id }) => id));
    return {
      tasks: this.#tasks.listFacts(projectId, day, lines),
      ownWork: lines.filter(({ id }) => own.has(id)).map(({ text }) => text),
    };
  }
}
