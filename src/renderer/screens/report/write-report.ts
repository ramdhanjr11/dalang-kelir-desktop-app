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

/** The report as plain text, to paste anywhere. */
export function writeReport(report: Report, texts: Texts['report'], language: Language): string {
  const groups = report.groups.map(({ name, lines }) =>
    [
      name ?? texts.otherWork,
      ...lines.map((line) => `- ${texts.statuses[line.status]}: ${describeLine(line, texts)}`),
    ].join('\n'),
  );
  return [`${texts.title}, ${formatDay(report.day, language)}`, ...groups].join('\n\n');
}
