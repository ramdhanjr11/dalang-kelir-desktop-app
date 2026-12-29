import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { z } from 'zod';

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

async function run(folder: string, command: string[], maxBuffer: number): Promise<string> {
  const { stdout } = await execute('git', [...settings, ...command], {
    cwd: folder,
    // Nobody could answer a question in a hidden terminal.
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    windowsHide: true,
    timeout: TIME_LIMIT,
    maxBuffer,
  });
  return stdout.trim();
}

/** Runs Git in a folder and returns what it printed. */
export const runGit = (folder: string, ...command: string[]): Promise<string> =>
  run(folder, command, 20_000_000);

const tooLongSchema = z.object({
  code: z.literal('ERR_CHILD_PROCESS_STDIO_MAXBUFFER'),
  stdout: z.string(),
});

/** For a command that only reads and may print any amount. Git ends when it is enough. */
export async function readGitStart(
  folder: string,
  most: number,
  ...command: string[]
): Promise<{ text: string; isCut: boolean }> {
  try {
    return { text: await run(folder, command, most), isCut: false };
  } catch (error) {
    const { success, data } = tooLongSchema.safeParse(error);
    if (!success) throw error;
    // The last line may be only half there.
    return { text: data.stdout.slice(0, data.stdout.lastIndexOf('\n')), isCut: true };
  }
}
