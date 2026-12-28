import { startOf } from '../../../shared/day';
import type { Report, ReportLine } from '../../../shared/report';
import type { Texts } from '../../i18n/en';
import type { Language } from '../../i18n/language';

export const formatDay = (day: string, language: Language): string =>
  startOf(day).toLocaleDateString(language === 'en' ? 'en-GB' : language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export function describeLine({ text, steps }: ReportLine, texts: Texts['report']): string {
  return steps ? `${text}, ${texts.steps(steps.done, steps.total)}` : text;
}

/** What was done or is going on, in at most two lines. */
export function explainLine({ explanation }: ReportLine, texts: Texts): string[] {
  switch (explanation?.kind) {
    case 'text':
      return explanation.lines;
    case 'failure':
      return [texts.board.failures[explanation.failure]];
    case 'progress': {
      const { finished, current } = explanation;
      return [
        ...(finished ? [texts.report.finishedSteps(finished)] : []),
        ...(current ? [texts.report.currentStep(current)] : []),
      ];
    }
    default:
      return [];
  }
}

/** The report as plain text, to paste anywhere. */
export function writeReport(report: Report, all: Texts, language: Language): string {
  const texts = all.report;
  const groups = report.groups.map(({ name, lines }) =>
    [
      name ?? texts.otherWork,
      ...lines.flatMap((line) => [
        `- ${texts.statuses[line.status]}: ${describeLine(line, texts)}`,
        ...explainLine(line, all).map((text) => `  ${text}`),
      ]),
    ].join('\n'),
  );
  return [`${texts.title}, ${formatDay(report.day, language)}`, ...groups].join('\n\n');
}
