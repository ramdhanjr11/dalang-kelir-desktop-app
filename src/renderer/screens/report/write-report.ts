import { startOf } from '../../../shared/day';
import type { Report, ReportGroup, ReportLine } from '../../../shared/report';
import { reportSections, type ReportPoints } from '../../../shared/report-text';
import type { Texts } from '../../i18n/en';
import type { Language } from '../../i18n/language';

export const formatDay = (day: string, language: Language, hasWeekday = true): string =>
  startOf(day).toLocaleDateString(language === 'en' ? 'en-GB' : language, {
    ...(hasWeekday && { weekday: 'long' }),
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

/** What Dalang wrote, as text with headings and points. */
function writePoints(points: ReportPoints, texts: Texts['report']): string {
  return reportSections
    .filter((section) => points[section].length > 0)
    .map((section) =>
      [
        texts.sections[section],
        ...points[section].map(({ title, text }) => `* ${title}: ${text}`),
      ].join('\n'),
    )
    .join('\n\n');
}

/** The complete text of a project as it was saved, if there is one. */
export function readText({ written }: ReportGroup, texts: Texts['report']): string | undefined {
  if (!written) return undefined;
  return 'text' in written ? written.text : writePoints(written.points, texts);
}

/** What the text of a project does not have yet. Without a text, that is everything. */
export const listRest = ({ lines, written }: ReportGroup): ReportLine[] =>
  written ? lines.filter(({ id }) => written.laterIds.includes(id)) : lines;

const writeLine = (line: ReportLine, all: Texts): string[] => [
  `- ${all.report.statuses[line.status]}: ${describeLine(line, all.report)}`,
  ...explainLine(line, all).map((text) => `  ${text}`),
];

interface WriteOptions {
  all: Texts;
  language: Language;
  /** Changes that are typed but not saved yet, by project. */
  drafts?: Record<string, string>;
}

/** The report as plain text, to paste anywhere. A single project is named in the title. */
export function writeReport(
  { day, groups }: Report,
  { all, language, drafts = {} }: WriteOptions,
): string {
  const texts = all.report;
  const nameOf = ({ name }: ReportGroup) => name ?? texts.otherWork;
  const [only] = groups.length === 1 && groups[0]?.name ? groups : [];
  const parts = groups.map((group) => {
    const text = readText(group, texts) && (drafts[group.projectId] ?? readText(group, texts));
    const rest = listRest(group).flatMap((line) => writeLine(line, all));
    const body = [...(text ? [text] : []), ...rest].join('\n');
    return only ? body : `${nameOf(group)}\n${body}`;
  });
  const title = `${texts.title}, ${formatDay(day, language, false)}`;
  return [only ? `${title}: ${nameOf(only)}` : title, ...parts].join('\n\n');
}
