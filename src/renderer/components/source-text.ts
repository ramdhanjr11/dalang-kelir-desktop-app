import type { TaskSource } from '../../shared/board';
import type { Texts } from '../i18n/en';

export const hostNames = { github: 'GitHub', gitlab: 'GitLab' };

export function sourceText(source: TaskSource, texts: Texts): string {
  if (source.kind === 'local') return texts.board.local;
  return `${hostNames[source.kind]} #${String(source.number)}`;
}

export const findIssuePage = ({ repository, number }: { repository: string; number: number }) =>
  `https://github.com/${repository}/issues/${String(number)}`;
