import { createHash } from 'node:crypto';
import type { TaskSource } from '../../../shared/board';
import { showAll } from '../../platform/invisible';
import { removeSecrets } from '../../platform/remove-secrets';

type HostSource = Exclude<TaskSource, { kind: 'local' }>;

const LONGEST_TITLE = 200;
const LONGEST_TEXT = 20_000;

/**
 * The same issue has the same id on every computer, so two of them that get it before they sync
 * still have one card. The id is also the name of a branch, so nothing of the issue is in it.
 */
export function createIssueId(projectId: string, source: HostSource): string {
  const { kind, repository, number } = source;
  const place = 'address' in source ? [source.address] : [];
  const name = [projectId, kind, ...place, repository.toLowerCase(), String(number)].join('\n');
  return createHash('sha256').update(name).digest('hex').slice(0, 32);
}

/** Anyone may have written it, so the user has to see everything that an agent will read. */
export function cleanIssue(issue: { title: string; body: string }) {
  const title = showAll(issue.title.replace(/[\r\n\t]/g, ' ')).trim();
  return {
    title: removeSecrets(title).slice(0, LONGEST_TITLE) || '?',
    description: removeSecrets(showAll(issue.body)).trim().slice(0, LONGEST_TEXT),
  };
}
