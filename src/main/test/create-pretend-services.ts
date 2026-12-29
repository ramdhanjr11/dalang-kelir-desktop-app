import { vi } from 'vitest';
import { ServiceError, type CodeHost, type OtherService } from '../modules/vault';

/** Knows keys that look like `key-of-me` and never uses the internet. */
export const createPretendHost = () => ({
  readLogin: vi.fn<CodeHost['readLogin']>(({ key }) => {
    const [, login] = /^key-of-(\w+)/.exec(key) ?? [];
    return login ? Promise.resolve(login) : Promise.reject(new ServiceError(401, 'Bad key'));
  }),
  listIssues: vi.fn<CodeHost['listIssues']>(() =>
    Promise.resolve([{ number: 7, title: 'Broken link', body: 'On the first page' }]),
  ),
  readIssue: vi.fn<CodeHost['readIssue']>((_access, number) =>
    Promise.resolve({ number, title: 'Broken link', body: 'On the first page' }),
  ),
  createIssue: vi.fn<CodeHost['createIssue']>(({ repository }) =>
    Promise.resolve(`https://github.com/${repository}/issues/8`),
  ),
  commentIssue: vi.fn<CodeHost['commentIssue']>(({ repository }, number) =>
    Promise.resolve(`https://github.com/${repository}/issues/${String(number)}#comment`),
  ),
  closeIssue: vi.fn<CodeHost['closeIssue']>(() => Promise.resolve()),
  openPullRequest: vi.fn<CodeHost['openPullRequest']>(({ repository }) =>
    Promise.resolve(`https://github.com/${repository}/pull/9`),
  ),
});

export const createPretendOther = () => ({
  call: vi.fn<OtherService['call']>(() =>
    Promise.resolve({ isOk: true, status: 200, text: '{"done":true}' }),
  ),
});

export const createPretendServices = () => ({
  github: createPretendHost(),
  gitlab: createPretendHost(),
  other: createPretendOther(),
});
