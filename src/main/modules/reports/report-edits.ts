import type { AppEvent } from '../../../shared/events';
import type { ReportLine } from '../../../shared/report';

/** What the user added to a report or left out of it. */
export class ReportEdits {
  readonly #ownWork = new Map<string, ReportLine[]>();
  readonly #leftOut = new Map<string, Set<string>>();

  listOwnWork(projectId: string, day: string): ReportLine[] {
    return this.#ownWork.get(`${projectId} ${day}`) ?? [];
  }

  isLeftOut(day: string, lineId: string): boolean {
    return this.#leftOut.get(day)?.has(lineId) ?? false;
  }

  reset(): void {
    this.#ownWork.clear();
    this.#leftOut.clear();
  }

  readonly apply = ({ type, projectId, payload }: AppEvent): void => {
    switch (type) {
      case 'report.work_added': {
        const { day, workId, text } = payload;
        const line: ReportLine = { id: workId, status: 'done', text };
        this.#ownWork.set(`${projectId} ${day}`, [...this.listOwnWork(projectId, day), line]);
        break;
      }
      case 'report.line_left_out': {
        const lines = this.#leftOut.get(payload.day) ?? new Set<string>();
        this.#leftOut.set(payload.day, lines.add(payload.lineId));
        break;
      }
      case 'report.restored':
        this.#leftOut.delete(payload.day);
        break;
      default:
        break;
    }
  };
}
