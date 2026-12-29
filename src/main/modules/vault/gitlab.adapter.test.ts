import { expect, it, vi } from 'vitest';
import type { ServiceAccess } from './code-host';
import { createGitLab } from './gitlab.adapter';
import { ServiceError, type Fetch } from './service-request';

const access: ServiceAccess = {
  key: 'pretend-key',
  address: 'https://git.example.com',
  repository: 'team/web/store',
  scheme: 'bearer',
};
const PROJECT = 'https://git.example.com/api/v4/projects/team%2Fweb%2Fstore';

function setUp(answer: unknown, status = 200) {
  const fetch = vi.fn<Fetch>(() =>
    Promise.resolve(new Response(JSON.stringify(answer), { status })),
  );
  return { fetch, gitlab: createGitLab(fetch) };
}

it('reads whose key it is, only at its own address', async () => {
  const { fetch, gitlab } = setUp({ username: 'me' });
  expect(await gitlab.readLogin(access)).toBe('me');
  const [url, options] = fetch.mock.calls[0] ?? [];
  expect(url).toBe('https://git.example.com/api/v4/user');
  expect(options).toMatchObject({
    redirect: 'error',
    headers: { authorization: 'Bearer pretend-key' },
  });
});

it('uses the number that people see for an issue', async () => {
  const { fetch, gitlab } = setUp([{ id: 900, iid: 4, title: 'Slow page', description: null }]);
  expect(await gitlab.listIssues(access)).toEqual([{ number: 4, title: 'Slow page', body: '' }]);
  expect(fetch.mock.calls[0]?.[0]).toBe(`${PROJECT}/issues?state=opened&per_page=50`);
});

it('opens a merge request, comments and closes', async () => {
  const made = setUp({ web_url: 'https://git.example.com/team/web/store/-/merge_requests/3' }, 201);
  const pullRequest = { title: 'Sign-in', body: 'Done', head: 'dalang/1', base: 'main' };
  expect(await made.gitlab.openPullRequest(access, pullRequest)).toMatch(/merge_requests\/3$/);
  expect(made.fetch.mock.calls[0]?.[0]).toBe(`${PROJECT}/merge_requests`);
  const sent = { title: 'Sign-in', description: 'Done', source_branch: 'dalang/1' };
  const body = JSON.stringify({ ...sent, target_branch: 'main' });
  expect(made.fetch.mock.calls[0]?.[1]).toMatchObject({ method: 'POST', body });

  const noted = setUp({ id: 12 }, 201);
  expect(await noted.gitlab.commentIssue(access, 4, 'Fixed.')).toBe(
    'https://git.example.com/team/web/store/-/issues/4#note_12',
  );
  await noted.gitlab.closeIssue(access, 4);
  expect(noted.fetch.mock.calls[1]?.[0]).toBe(`${PROJECT}/issues/4`);
  expect(noted.fetch.mock.calls[1]?.[1]).toMatchObject({ method: 'PUT' });
});

it('passes on why GitLab refused, in both of its forms', async () => {
  const issue = { title: 'A', body: '' };
  await expect(
    setUp({ message: { title: ['is too long'] } }, 400).gitlab.createIssue(access, issue),
  ).rejects.toEqual(new ServiceError(400, '{"title":["is too long"]}'));
  await expect(
    setUp({ error: 'insufficient_scope' }, 403).gitlab.createIssue(access, issue),
  ).rejects.toEqual(new ServiceError(403, 'insufficient_scope'));
});
