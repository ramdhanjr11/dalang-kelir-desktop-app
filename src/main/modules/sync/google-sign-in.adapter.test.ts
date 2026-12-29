import { createHash } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { createGoogle, type Fetch } from './google-sign-in.adapter';

const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const SECRET = 'pretend-secret';
const tokens = { access_token: 'short', refresh_token: 'long', scope: SCOPE, expires_in: 3_599 };

function setUp(answer: unknown = tokens, status = 200) {
  const fetchTokens = vi.fn<Fetch>(() =>
    Promise.resolve(new Response(JSON.stringify(answer), { status })),
  );
  const opened: URL[] = [];
  /** What the browser does after the page is open. */
  const visit = vi.fn<(redirect: string, state: string) => Promise<unknown>>((redirect, state) =>
    fetch(`${redirect}/?state=${state}&code=pretend-code`),
  );
  const google = createGoogle(fetchTokens, async (link) => {
    const url = new URL(link);
    opened.push(url);
    const { searchParams } = url;
    await visit(searchParams.get('redirect_uri') ?? '', searchParams.get('state') ?? '');
  });
  return { google, fetchTokens, opened, visit };
}

const never = () => new AbortController().signal;
const readBody = (fetchTokens: ReturnType<typeof setUp>['fetchTokens']) =>
  new URLSearchParams(fetchTokens.mock.calls[0]?.[1].body as string);

it('signs in through the browser and proves that it asked itself', async () => {
  const { google, fetchTokens, opened } = setUp();
  expect(await google.signIn(SECRET, never())).toBe('long');
  const asked = opened[0]?.searchParams;
  const sent = readBody(fetchTokens);
  expect(opened[0]?.host).toBe('accounts.google.com');
  expect(opened[0]?.href).not.toContain(SECRET);
  expect(asked?.get('scope')).toBe(SCOPE);
  expect(asked?.get('redirect_uri')).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  const verifier = sent.get('code_verifier') ?? '';
  expect(asked?.get('code_challenge')).toBe(
    createHash('sha256').update(verifier).digest('base64url'),
  );
  expect(sent.get('code')).toBe('pretend-code');
  expect(fetchTokens.mock.calls[0]?.[0]).toBe('https://oauth2.googleapis.com/token');
  expect(fetchTokens.mock.calls[0]?.[1].redirect).toBe('error');
});

it('ignores an answer that does not belong to this sign-in', async () => {
  const { google, fetchTokens, visit } = setUp();
  visit.mockImplementation(async (redirect, state) => {
    const wrong = await fetch(`${redirect}/?state=other&code=wrong-code`);
    expect(wrong.status).toBe(404);
    await fetch(`${redirect}/?state=${state}&code=right-code`);
  });
  await google.signIn(SECRET, never());
  expect(readBody(fetchTokens).get('code')).toBe('right-code');
});

it('stops when the user says no in the browser or cancels in the app', async () => {
  const { google, fetchTokens, visit } = setUp();
  visit.mockImplementationOnce((redirect, state) =>
    fetch(`${redirect}/?state=${state}&error=access_denied`),
  );
  await expect(google.signIn(SECRET, never())).rejects.toThrow('sign_in_stopped');
  const cancel = new AbortController();
  visit.mockImplementationOnce(() => {
    cancel.abort();
    return Promise.resolve();
  });
  await expect(google.signIn(SECRET, cancel.signal)).rejects.toThrow('sign_in_stopped');
  expect(fetchTokens).not.toHaveBeenCalled();
});

it('refuses a sign-in without the right to use its own files', async () => {
  const { google } = setUp({ ...tokens, scope: 'openid' });
  await expect(google.signIn(SECRET, never())).rejects.toThrow('google_refused');
});

it.each([
  [400, { error: 'invalid_grant' }, 'google_signed_out'],
  [401, { error: 'invalid_client' }, 'secret_refused'],
  [400, { error: 'invalid_request' }, 'google_refused'],
  [503, 'busy', 'google_offline'],
])('understands the answer %i %j', async (status, answer, reason) => {
  const { google } = setUp(answer, status);
  const access = { secret: SECRET, refreshToken: 'long' };
  await expect(google.getToken(access)).rejects.toThrow(reason);
});

it('uses a token until shortly before it ends', async () => {
  vi.useFakeTimers();
  const { google, fetchTokens } = setUp();
  const access = { secret: SECRET, refreshToken: 'long' };
  fetchTokens.mockImplementation(() => Promise.resolve(new Response(JSON.stringify(tokens))));
  expect(await google.getToken(access)).toBe('short');
  await google.getToken(access);
  expect(fetchTokens).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(58 * 60_000);
  await google.getToken(access);
  expect(fetchTokens).toHaveBeenCalledTimes(2);
  vi.useRealTimers();
});

it('says nothing about the request when Google cannot be reached', async () => {
  const { google, fetchTokens } = setUp();
  fetchTokens.mockRejectedValue(new Error(`failed with ${SECRET}`));
  const access = { secret: SECRET, refreshToken: 'long' };
  await expect(google.getToken(access)).rejects.toThrow(/^google_offline$/);
});
