import { ChildProcess, spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { TerminalOptions } from '../agent-provider';
import { openTerminal } from './open-terminal';

vi.mock('node:child_process', { spy: true });

const realPlatform = process.platform;
const setPlatform = (value: string) => Object.defineProperty(process, 'platform', { value });
let child: ChildProcess;

const options: TerminalOptions = {
  folder: '/work/me & "you"',
  instructions: 'You lead "Shop" & %PATH%.',
  model: 'claude-opus-5-6',
  resume: 'a1b2-c3',
  builtInTools: ['Read'],
  appTools: [],
  checkTool: () => Promise.resolve({ allowed: true }),
  onAsked: () => ({}),
  onEvent: () => undefined,
};

function pretendWindow(event: 'spawn' | 'error') {
  vi.mocked(spawn).mockImplementation(() => {
    child = new ChildProcess();
    queueMicrotask(() => child.emit(event, new Error('ENOENT')));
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

it('opens Claude Code without names, texts or the key on the command line', async () => {
  vi.stubEnv('GITHUB_TOKEN', 'pretend');
  pretendWindow('spawn');
  const terminal = await openTerminal(options, process.execPath);
  const [, words, given] = vi.mocked(spawn).mock.lastCall ?? [];
  const command = words?.join(' ') ?? '';
  const environment = given?.env ?? {};
  const key = environment['DALANG_TERMINAL_KEY'] ?? '';
  expect(command).toContain('"--resume" "a1b2-c3"');
  expect(command).toContain('"--tools" "Read"');
  expect(command).not.toMatch(/you|Shop|PATH%/);
  expect(given?.cwd).toBe(options.folder);
  expect(Object.values(environment)).not.toContain('pretend');

  const files = environment['DALANG_FILES'] ?? '';
  const written = readdirSync(files).map((name) => readFileSync(join(files, name), 'utf8'));
  expect(written.join()).toContain('You lead "Shop"');
  expect(key.length).toBeGreaterThan(40);
  expect(written.join() + command).not.toContain(key);

  child.emit('exit', 0);
  await terminal.closed;
  expect(existsSync(files)).toBe(false);
});

it('accepts nothing on the command line that could be a command', async () => {
  pretendWindow('spawn');
  const model = 'opus" & calc "';
  await expect(openTerminal({ ...options, model }, process.execPath)).rejects.toThrow();
  expect(spawn).not.toHaveBeenCalled();
});

it('says what is missing', async () => {
  pretendWindow('error');
  await expect(openTerminal(options, process.execPath)).rejects.toThrow('no_terminal');
  await expect(openTerminal(options, '/nowhere/claude.exe')).rejects.toThrow('no_claude');
  setPlatform('linux');
  await expect(openTerminal(options, process.execPath)).rejects.toThrow('no_terminal');
});
