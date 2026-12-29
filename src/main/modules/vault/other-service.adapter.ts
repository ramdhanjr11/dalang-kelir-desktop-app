import { REMOVED } from '../../platform/remove-secrets';
import type { ServiceAccess } from './code-host';
import { sendRequest, writeSignIn, type Fetch } from './service-request';

const LONGEST_ANSWER = 20_000;

export interface ServiceCall {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** The whole address, from `findServiceUrl`. */
  url: string;
  body?: string | undefined;
}

export interface OtherService {
  call: (
    access: ServiceAccess,
    call: ServiceCall,
  ) => Promise<{ isOk: boolean; status: number; text: string }>;
}

/** Gives the whole address, or undefined if the path leads out of the service. */
export function findServiceUrl(address: string, path: string): string | undefined {
  if (!path.startsWith('/') || !URL.canParse(`${address}${path}`)) return undefined;
  const base = new URL(address);
  const url = new URL(`${address}${path}`);
  const root = base.pathname.replace(/\/$/, '');
  const isInside = url.origin === base.origin && url.pathname.startsWith(`${root}/`);
  // Some servers read an encoded slash or dot as a way up.
  const isClear = !/%2f|%5c|%2e/i.test(url.pathname) && !url.hash && !url.username;
  return isInside && isClear ? url.href : undefined;
}

/** Stops reading when it has enough, because an answer can be endless. */
async function readStart(response: Response): Promise<string> {
  const decoder = new TextDecoder();
  let text = '';
  const reader = response.body?.getReader();
  while (reader && text.length < LONGEST_ANSWER) {
    const part = await reader.read();
    if (part.done) return text;
    text += decoder.decode(part.value as Uint8Array, { stream: true });
  }
  await reader?.cancel();
  return text.length >= LONGEST_ANSWER ? `${text.slice(0, LONGEST_ANSWER)}\n[cut]` : text;
}

export function createOtherService(fetch: Fetch): OtherService {
  return {
    call: async (access, { method, url, body }) => {
      const response = await sendRequest(fetch, { url, access, method, body });
      const answer = await readStart(response);
      // A service may send back what it was sent.
      const text = [access.key, writeSignIn(access).replace(/^\w+ /, '')].reduce(
        (result, secret) => result.replaceAll(secret, REMOVED),
        answer,
      );
      return { isOk: response.ok, status: response.status, text };
    },
  };
}
