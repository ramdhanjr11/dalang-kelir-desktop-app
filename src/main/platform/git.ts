import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);

/** Where a folder sends its work, or undefined when it has no such address. */
export const findRemote = (folder: string): Promise<string | undefined> =>
  runGit(folder, 'remote', 'get-url', 'origin').catch(() => undefined);

/**
 * Runs Git in a folder and returns what it printed. Hooks are off, because an agent can write
 * files in a repository and a hook would run them without asking.
 */
export async function runGit(folder: string, ...command: string[]): Promise<string> {
  const settings = ['-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false'];
  const { stdout } = await execute('git', [...settings, '-c', 'core.longpaths=true', ...command], {
    cwd: folder,
    // Nobody could answer a question in a hidden terminal.
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    windowsHide: true,
    timeout: 60_000,
    maxBuffer: 20_000_000,
  });
  return stdout.trim();
}
