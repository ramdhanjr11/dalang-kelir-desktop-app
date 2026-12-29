import type { AppEvent } from '../../../shared/events';
import type { ReportLanguage, WrittenReport } from '../../../shared/report-text';

interface TextRef {
  projectId: string;
  day: string;
  language: ReportLanguage;
}

/** What was written about each project and day, once per language. */
export class ReportTexts {
  readonly #texts = new Map<string, WrittenReport>();

  find({ projectId, day, language }: TextRef): WrittenReport | undefined {
    return this.#texts.get(`${projectId} ${day} ${language}`);
  }

  reset(): void {
    this.#texts.clear();
  }

  readonly apply = ({ type, projectId, payload }: AppEvent): void => {
    switch (type) {
      case 'report.written': {
        const { day, language, points } = payload;
        this.#texts.set(`${projectId} ${day} ${language}`, { points, laterIds: [] });
        break;
      }
      case 'report.edited': {
        const { day, language, text } = payload;
        const key = `${projectId} ${day} ${language}`;
        const laterIds = this.#texts.get(key)?.laterIds ?? [];
        if (text) this.#texts.set(key, { text, laterIds });
        else this.#texts.delete(key);
        break;
      }
      case 'report.work_added':
        for (const language of ['en', 'id'] as const) {
          this.find({ projectId, day: payload.day, language })?.laterIds.push(payload.workId);
        }
        break;
      default:
        break;
    }
  };
}
