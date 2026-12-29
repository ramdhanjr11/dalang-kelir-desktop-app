import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { Refusal } from '../../refusal';
import { waitForSignIn } from './wait-for-sign-in';

export type Fetch = (url: string, options: RequestInit) => Promise<Response>;

/** Names the app at Google. It is public, unlike the secret that the user pastes. */
const CLIENT_ID = '920280457220-bglti87nutidio5flnipnbekl0v80m65.apps.googleusercontent.com';
/** Only files that the app made itself. */
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const LONGEST_WAIT = 30_000;
/** A token is not used in its last minutes, so it does not end in the middle of a sync. */
const TOKEN_RESERVE = 5 * 60_000;

export interface GoogleAccess {
  secret: string;
  refreshToken: string;
}

export interface Google {
  /** Opens the browser and waits there for the user. Gives the refresh token. */
  signIn: (secret: string, signal: AbortSignal) => Promise<string>;
  /** Gives a token that works for about an hour. */
  getToken: (access: GoogleAccess) => Promise<string>;
}

const tokenSchema = z.object({
  access_token: z.string().min(1),
  /** In seconds. */
  expires_in: z.number(),
  refresh_token: z.string().min(1).optional(),
  scope: z.string(),
});
const errorSchema = z.object({ error: z.string() });

async function readRefusal(response: Response): Promise<Refusal> {
  if (response.status >= 500) return new Refusal('google_offline');
  const parsed = errorSchema.safeParse(await response.json().catch(() => undefined));
  const error = parsed.success ? parsed.data.error : '';
  if (error === 'invalid_grant') return new Refusal('google_signed_out');
  if (error === 'invalid_client') return new Refusal('secret_refused');
  return new Refusal('google_refused');
}

function createSignInUrl(redirect: string, state: string, verifier: string): string {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  url.search = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: redirect,
    response_type: 'code',
    scope: SCOPE,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    // Without these, Google gives a refresh token only the first time.
    access_type: 'offline',
    prompt: 'consent',
  }).toString();
  return url.href;
}

function createTokenRequest(fetch: Fetch) {
  return async (secret: string, content: Record<string, string>) => {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      redirect: 'error',
      signal: AbortSignal.timeout(LONGEST_WAIT),
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: secret,
        ...content,
      }).toString(),
    }).catch(() => {
      // The reason may hold parts of the request, so it goes no further.
      throw new Refusal('google_offline');
    });
    if (!response.ok) throw await readRefusal(response);
    const tokens = tokenSchema.parse(await response.json());
    if (!tokens.scope.split(' ').includes(SCOPE)) throw new Refusal('google_refused');
    return tokens;
  };
}

/** Signs in through the normal browser, so the app never sees the password. */
export function createGoogle(fetch: Fetch, openLink: (url: string) => Promise<void>): Google {
  const askForTokens = createTokenRequest(fetch);
  /** The last token, only in memory. */
  let last: { refreshToken: string; token: string; endsAt: number } | undefined;
  return {
    signIn: async (secret, signal) => {
      const state = randomBytes(24).toString('base64url');
      const verifier = randomBytes(48).toString('base64url');
      const { code, redirect } = await waitForSignIn({
        state,
        signal,
        open: (address) => openLink(createSignInUrl(address, state, verifier)),
      });
      const tokens = await askForTokens(secret, {
        grant_type: 'authorization_code',
        code,
        code_verifier: verifier,
        redirect_uri: redirect,
      });
      if (!tokens.refresh_token) throw new Refusal('google_refused');
      return tokens.refresh_token;
    },
    getToken: async ({ secret, refreshToken }) => {
      if (last?.refreshToken === refreshToken && Date.now() < last.endsAt) return last.token;
      const content = { grant_type: 'refresh_token', refresh_token: refreshToken };
      const { access_token: token, expires_in: seconds } = await askForTokens(secret, content);
      last = { refreshToken, token, endsAt: Date.now() + seconds * 1_000 - TOKEN_RESERVE };
      return token;
    },
  };
}
