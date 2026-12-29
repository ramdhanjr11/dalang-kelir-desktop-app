import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);

/** Long enough for every file of a very large project. */
const TIME_LIMIT = 30 * 60_000;

/** Hooks are off, because an agent can write files in a repository and a hook would run them. */
const settings = [
  'core.hooksPath=/dev/null',
  'core.fsmonitor=false',
  'core.longpaths=true',
  // Gives up after a minute without a connection, but never on a slow one.
  'http.lowSpeedLimit=1',
  'http.lowSpeedTime=60',
].flatMap((setting) => ['-c', setting]);

/** Where a folder sends its work, or undefined when it has no such address. */
export const findRemote = (folder: string): Promise<string | undefined> =>
  runGit(folder, 'remote', 'get-url', 'origin').catch(() => undefined);

/** Runs Git in a folder and returns what it printed. */
export async function runGit(folder: string, ...command: string[]): Promise<string> {
  const { stdout } = await execute('git', [...settings, ...command], {
    cwd: folder,
    // Nobody could answer a question in a hidden terminal.
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    windowsHide: true,
    timeout: TIME_LIMIT,
    maxBuffer: 20_000_000,
  });
  return stdout.trim();
}
