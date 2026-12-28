import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { createAgentEnvironment } from './agent-environment';
import { removeSecrets } from './remove-secrets';

const TIME_LIMIT = 10 * 60_000;
const OUTPUT_LIMIT = 20_000;

/** A shell starts other programs, and ending only the shell would leave those running. */
function endTree({ pid }: ChildProcess): void {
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

export interface CommandResult {
  /** Null when it was stopped before it ended. */
  exitCode: number | null;
  /** The end of what it printed, without known kinds of keys. */
  output: string;
}

/** Runs one command line in a folder, without the keys of this computer's environment. */
export function runCommand(
  command: string,
  folder: string,
  signal: AbortSignal,
): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, {
      cwd: folder,
      shell: true,
      windowsHide: true,
      detached: process.platform !== 'win32',
      env: createAgentEnvironment(process.env),
      stdio: ['ignore', 'pipe', 'pipe'],
    });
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
    signal.addEventListener('abort', end, { once: true });
    const cleanUp = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', end);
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
