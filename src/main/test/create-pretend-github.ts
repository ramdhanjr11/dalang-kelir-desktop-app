import { vi } from 'vitest';
import { GitHubError, type GitHub } from '../modules/vault';

/** Knows keys that look like `key-of-me` and never uses the internet. */
export const createPretendGitHub = () => ({
  readLogin: vi.fn<GitHub['readLogin']>((key) => {
    const [, login] = /^key-of-(\w+)/.exec(key) ?? [];
    return login ? Promise.resolve(login) : Promise.reject(new GitHubError(401, 'Bad key'));
  }),
  listIssues: vi.fn<GitHub['listIssues']>(() =>
    Promise.resolve([{ number: 7, title: 'Broken link', body: 'On the first page' }]),
  ),
  readIssue: vi.fn<GitHub['readIssue']>((_access, number) =>
    Promise.resolve({ number, title: 'Broken link', body: 'On the first page' }),
  ),
  createIssue: vi.fn<GitHub['createIssue']>(({ repository }) =>
    Promise.resolve(`https://github.com/${repository}/issues/8`),
  ),
  commentIssue: vi.fn<GitHub['commentIssue']>(({ repository }, number) =>
    Promise.resolve(`https://github.com/${repository}/issues/${String(number)}#comment`),
  ),
  closeIssue: vi.fn<GitHub['closeIssue']>(() => Promise.resolve()),
  openPullRequest: vi.fn<GitHub['openPullRequest']>(({ repository }) =>
    Promise.resolve(`https://github.com/${repository}/pull/9`),
  ),
});
