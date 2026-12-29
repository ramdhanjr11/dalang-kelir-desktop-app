import { ChildProcess, spawn } from 'node:child_process';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openSignIn } from './sign-in';

vi.mock('node:child_process', { spy: true });

const realPlatform = process.platform;
const setPlatform = (value: string) => Object.defineProperty(process, 'platform', { value });
const ENGINE = '/Users/me & you/claude.exe';

/** Pretends that the window closes like this, and opens nothing. */
function pretendEnd(event: 'exit' | 'error', value: unknown) {
  vi.mocked(spawn).mockImplementation(() => {
    const child = new ChildProcess();
    queueMicrotask(() => child.emit(event, value));
    return child;
  });
}

beforeEach(() => {
  setPlatform('win32');
});
afterEach(() => {
  setPlatform(realPlatform);
  vi.unstubAllEnvs();
  vi.mocked(spawn).mockReset();
});

it('opens the sign-in of Claude Code without its folder on the command line', async () => {
  vi.stubEnv('ANTHROPIC_API_KEY', 'pretend');
  pretendEnd('exit', 1);
  await openSignIn(ENGINE);
  const [, commandLine, options] = vi.mocked(spawn).mock.lastCall ?? [];
  expect(commandLine?.join(' ')).toContain('.\\claude.exe auth login');
  expect(commandLine?.join(' ')).not.toContain('you');
  expect(options?.cwd).toBe('/Users/me & you');
  expect(Object.values(options?.env ?? {})).not.toContain('pretend');
});

it('says when no window could be opened', async () => {
  pretendEnd('error', new Error('ENOENT'));
  await expect(openSignIn(ENGINE)).rejects.toThrow('no_terminal');
  setPlatform('linux');
  await expect(openSignIn(ENGINE)).rejects.toThrow('no_terminal');
});
