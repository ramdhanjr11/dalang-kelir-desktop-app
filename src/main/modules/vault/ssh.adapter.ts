import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  readServerAddress,
  serverKeySchema,
  type Server,
  type ServerKey,
} from '../../../shared/server';
import { followOptions, followProcess, type CommandResult } from '../../platform/follow-process';
import type { ServiceAccess } from './code-host';
import { ServiceError } from './service-request';
import { writeKnownHost, writeLookArguments, writeSshArguments } from './ssh-arguments';

/** The status of a `ServiceError` when a server shows another key than the confirmed one. */
export const SERVER_CHANGED = 495;

export interface Ssh {
  /** Reads what identifies the server, without signing in. */
  readHostKey: (server: Server) => Promise<string>;
  /** Runs one command on the server. The key of the access comes from `writeServerKey`. */
  run: (
    access: Pick<ServiceAccess, 'key' | 'address' | 'signal'>,
    command: string,
  ) => Promise<CommandResult>;
}

export const writeServerKey = ({ hostKey, keyFile }: ServerKey): string =>
  JSON.stringify({ hostKey, keyFile });

/** The one of Windows itself works with the keys that Windows keeps. */
const findProgram = (): string =>
  process.platform === 'win32'
    ? join(process.env['SystemRoot'] ?? 'C:\\Windows', 'System32', 'OpenSSH', 'ssh.exe')
    : 'ssh';

/** Reads the key from the line that `ssh` wrote about the server. */
export function findHostKey(knownHosts: string): string | undefined {
  const hostKey = knownHosts.trim().split(/\s+/).slice(1, 3).join(' ');
  return serverKeySchema.safeParse({ hostKey }).success ? hostKey : undefined;
}

/** `ssh` ends with 255 when the connection itself failed, and then says why. */
export function findSshFailure({ exitCode, output }: CommandResult): ServiceError | undefined {
  if (exitCode !== 255) return undefined;
  if (/host key verification failed/i.test(output)) {
    return new ServiceError(SERVER_CHANGED, 'The server shows another fingerprint than before.');
  }
  if (/permission denied|too many authentication failures/i.test(output)) {
    return new ServiceError(401, 'The server did not accept the SSH key.');
  }
  return /^(?:ssh: |kex_|connection |client_loop|banner )/im.test(output)
    ? new ServiceError(0, 'The server could not be reached.')
    : undefined;
}

/** Gives `ssh` a list of known servers for one connection, so the one of the user stays as it is. */
async function withKnownHosts<Value>(use: (path: string) => Promise<Value>): Promise<Value> {
  const folder = await mkdtemp(join(tmpdir(), 'dalang-ssh-'));
  try {
    return await use(join(folder, 'known_hosts'));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

const start = (options: string[], signal?: AbortSignal) =>
  followProcess(spawn(findProgram(), options, followOptions), signal);

/** `ssh-keyscan` of Windows fails with many servers, so `ssh` itself writes down what it sees. */
const readHostKey: Ssh['readHostKey'] = (server) =>
  withKnownHosts(async (knownHosts) => {
    await start(writeLookArguments(server, knownHosts));
    const hostKey = findHostKey(await readFile(knownHosts, 'utf8').catch(() => ''));
    if (!hostKey) throw new ServiceError(0, 'The server could not be reached.');
    return hostKey;
  });

const run: Ssh['run'] = ({ key, address, signal }, command) =>
  withKnownHosts(async (knownHosts) => {
    const server = readServerAddress(address);
    const serverKey = serverKeySchema.parse(JSON.parse(key));
    await writeFile(knownHosts, writeKnownHost(server, serverKey.hostKey));
    signal?.throwIfAborted();
    const options = writeSshArguments(server, serverKey, { knownHosts, command });
    const result = await start(options, signal);
    const failure = findSshFailure(result);
    if (failure) throw failure;
    return result;
  });

export const createSsh = (): Ssh => ({ readHostKey, run });
