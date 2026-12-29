import { expect, it, vi } from 'vitest';
import type { ServiceAccess } from './code-host';
import { createGitHub } from './github.adapter';
import { ServiceError } from './service-request';

const KEY = 'pretend-key';
const access: ServiceAccess = {
  key: KEY,
  address: 'https://github.com',
  repository: 'me/store',
  scheme: 'bearer',
};

function setUp(answer: unknown, status = 200) {
  const fetch = vi.fn<Parameters<typeof createGitHub>[0]>(() =>
    Promise.resolve(new Response(JSON.stringify(answer), { status })),
  );
  return { fetch, github: createGitHub(fetch) };
}

it('sends the key only to GitHub and never follows a redirect', async () => {
  const { fetch, github } = setUp({ login: 'me' });
  expect(await github.readLogin(access)).toBe('me');
  const [url, options] = fetch.mock.calls[0] ?? [];
  expect(url).toBe('https://api.github.com/user');
  expect(url).not.toContain(KEY);
  expect(options).toMatchObject({
    method: 'GET',
    redirect: 'error',
    headers: { authorization: `Bearer ${KEY}` },
  });
});

it('lists issues without the pull requests', async () => {
  const { github } = setUp([
    { number: 2, title: 'Broken link', body: null },
    { number: 1, title: 'A change', body: '', pull_request: {} },
  ]);
  expect(await github.listIssues(access)).toEqual([{ number: 2, title: 'Broken link', body: '' }]);
});

it('opens a pull request in the repository of the project', async () => {
  const { fetch, github } = setUp({ html_url: 'https://github.com/me/store/pull/3' }, 201);
  const pullRequest = { title: 'Sign-in', body: 'Done', head: 'dalang/1', base: 'main' };
  expect(await github.openPullRequest(access, pullRequest)).toMatch(/pull\/3$/);
  expect(fetch.mock.calls[0]?.[0]).toBe('https://api.github.com/repos/me/store/pulls');
  expect(fetch.mock.calls[0]?.[1]).toMatchObject({
    method: 'POST',
    body: JSON.stringify(pullRequest),
  });
});

it('passes on why GitHub refused', async () => {
  const answer = { message: 'Validation Failed', errors: [{ message: 'No commits.' }, {}] };
  const { github } = setUp(answer, 422);
  const error = new ServiceError(422, 'Validation Failed No commits.');
  await expect(github.createIssue(access, { title: 'A', body: '' })).rejects.toEqual(error);
});

it('says nothing about the request when GitHub cannot be reached', async () => {
  const github = createGitHub(() => Promise.reject(new Error(`failed with ${KEY}`)));
  await expect(github.readLogin(access)).rejects.toEqual(
    new ServiceError(0, 'The service could not be reached.'),
  );
});

it('comments on an issue and closes it', async () => {
  const { fetch, github } = setUp({ html_url: 'https://github.com/me/store/issues/7#c' });
  await github.commentIssue(access, 7, 'Fixed.');
  const { github: second, fetch: other } = setUp({});
  await second.closeIssue(access, 7);
  const issue = 'https://api.github.com/repos/me/store/issues/7';
  expect(fetch.mock.calls[0]?.[0]).toBe(`${issue}/comments`);
  expect(other.mock.calls[0]?.[0]).toBe(issue);
  expect(other.mock.calls[0]?.[1]).toMatchObject({ method: 'PATCH', body: '{"state":"closed"}' });
});
