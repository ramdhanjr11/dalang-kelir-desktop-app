import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Refusal } from '../../refusal';

const LONGEST_WAIT = 5 * 60_000;

interface SignInOptions {
  /** Proves that an answer belongs to this sign-in. */
  state: string;
  signal: AbortSignal;
  /** Opens the sign-in, which must come back to this address. */
  open: (redirect: string) => Promise<void>;
}

const page = `<!doctype html><meta charset="utf-8"><title>Dalang Kelir</title>
<p>You can close this page and go back to Dalang Kelir.</p>
<p lang="id">Halaman ini boleh ditutup. Kembali ke Dalang Kelir.</p>`;

/** Resolves with the code of the first answer that has the right state. */
function listenForCode(server: Server, state: string): Promise<string> {
  return new Promise((resolve, reject) => {
    server.on('request', (request, response) => {
      const { searchParams } = new URL(request.url ?? '/', 'http://127.0.0.1');
      // Any program or website can knock here, and must not be able to end the sign-in.
      if (searchParams.get('state') !== state) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, { 'content-type': 'text/html', connection: 'close' }).end(page);
      const code = searchParams.get('code');
      if (code) resolve(code);
      else reject(new Refusal('sign_in_stopped'));
    });
  });
}

function stopWhen(signal: AbortSignal): Promise<never> {
  return new Promise((_resolve, reject) => {
    const stop = () => {
      reject(new Refusal('sign_in_stopped'));
    };
    if (signal.aborted) stop();
    signal.addEventListener('abort', stop, { once: true });
  });
}

/** Listens on this computer only, for as long as the sign-in takes. */
export async function waitForSignIn({
  state,
  signal,
  open,
}: SignInOptions): Promise<{ code: string; redirect: string }> {
  const server = createServer();
  const stopped = stopWhen(AbortSignal.any([signal, AbortSignal.timeout(LONGEST_WAIT)]));
  try {
    server.listen(0, '127.0.0.1');
    await Promise.race([once(server, 'listening'), stopped]);
    const redirect = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
    const code = listenForCode(server, state);
    // It is awaited below, but a refusal can come while the browser still opens.
    code.catch(() => undefined);
    await Promise.race([open(redirect), stopped]);
    return { code: await Promise.race([code, stopped]), redirect };
  } finally {
    server.close();
  }
}
