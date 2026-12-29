import { execFile, type ChildProcess, type SpawnOptionsWithStdioTuple } from 'node:child_process';
import type { Readable } from 'node:stream';
import { removeSecrets } from './remove-secrets';

const TIME_LIMIT = 10 * 60_000;
export const OUTPUT_LIMIT = 20_000;

/** A shell starts other programs, and ending only the shell would leave those running. */
export function endTree({ pid }: { pid?: number | undefined }): void {
  if (pid === undefined) return;
  if (process.platform === 'win32') {
    execFile('taskkill', ['/pid', String(pid), '/T', '/F'], () => undefined);
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    // It ended by itself in the meantime.
  }
}

/** What a followed program needs to be started with. */
export const followOptions: SpawnOptionsWithStdioTuple<'ignore', 'pipe', 'pipe'> = {
  windowsHide: true,
  detached: process.platform !== 'win32',
  stdio: ['ignore', 'pipe', 'pipe'],
};

export interface CommandResult {
  /** Null when it was stopped before it ended. */
  exitCode: number | null;
  /** The end of what it printed, without known kinds of keys. */
  output: string;
}

/** Waits for a program and collects what it prints. Ends it when the agent stops. */
export function followProcess(
  child: ChildProcess & { stdout: Readable; stderr: Readable },
  signal: AbortSignal | undefined,
): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    let output = '';
    const collect = (chunk: string) => {
      output = (output + chunk).slice(-OUTPUT_LIMIT);
    };
    child.stdout.setEncoding('utf8').on('data', collect);
    child.stderr.setEncoding('utf8').on('data', collect);

    const end = () => {
      endTree(child);
    };
    const timer = setTimeout(end, TIME_LIMIT);
    signal?.addEventListener('abort', end, { once: true });
    const cleanUp = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', end);
    };
    child.once('error', (error) => {
      cleanUp();
      reject(error);
    });
    child.once('close', (exitCode) => {
      cleanUp();
      resolve({ exitCode, output: removeSecrets(output) });
    });
  });
}
