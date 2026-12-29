import type { TaskSource } from '../../shared/board';
import type { Texts } from '../i18n/en';

export const hostNames = { github: 'GitHub', gitlab: 'GitLab' };

export function sourceText(source: TaskSource, texts: Texts): string {
  if (source.kind === 'local') return texts.board.local;
  return `${hostNames[source.kind]} #${String(source.number)}`;
}

export function findIssuePage(source: Exclude<TaskSource, { kind: 'local' }>): string {
  const path = `issues/${String(source.number)}`;
  if (source.kind === 'github') return `https://github.com/${source.repository}/${path}`;
  return `${source.address ?? 'https://gitlab.com'}/${source.repository}/-/${path}`;
}
