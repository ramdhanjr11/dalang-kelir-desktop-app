import { ChildProcess, spawn } from 'node:child_process';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openTerminal } from './terminal';

vi.mock('node:child_process', { spy: true });

const realPlatform = process.platform;
const setPlatform = (value: string) => Object.defineProperty(process, 'platform', { value });

/** Pretends that the program ends like this, and opens nothing. */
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

it('opens in the folder without putting its name on the command line', async () => {
  pretendEnd('exit', 0);
  await openTerminal('C:/work & more');
  const [, commandLine, options] = vi.mocked(spawn).mock.lastCall ?? [];
  expect(options).toMatchObject({ cwd: 'C:/work & more' });
  expect(commandLine?.join(' ')).not.toContain('more');
});

it('gives the terminal no keys', async () => {
  vi.stubEnv('GITHUB_TOKEN', 'pretend');
  vi.stubEnv('ANTHROPIC_API_KEY', 'pretend');
  pretendEnd('exit', 0);
  await openTerminal('C:/work');
  const environment = vi.mocked(spawn).mock.lastCall?.[2].env ?? {};
  expect(Object.values(environment)).not.toContain('pretend');
});

it('says when no terminal could be opened', async () => {
  pretendEnd('exit', 1);
  await expect(openTerminal('C:/work')).rejects.toThrow('no_terminal');
  pretendEnd('error', new Error('ENOENT'));
  await expect(openTerminal('C:/work')).rejects.toThrow('no_terminal');
  setPlatform('linux');
  await expect(openTerminal('/work')).rejects.toThrow('no_terminal');
});
