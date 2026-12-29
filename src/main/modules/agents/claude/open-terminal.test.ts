import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { endTree } from '../../../platform/follow-process';
import type { TerminalOptions } from '../agent-provider';
import { openTerminal } from './open-terminal';

interface Settings {
  cwd: string;
  env: Record<string, string>;
}
const spawn = vi.hoisted(() =>
  vi.fn<(file: string, list: string[], settings: Settings) => object>(),
);
vi.mock('node-pty', () => ({ spawn }));
vi.mock('../../../platform/follow-process', () => ({ endTree: vi.fn() }));

const realPlatform = process.platform;
const setPlatform = (value: string) => Object.defineProperty(process, 'platform', { value });

const onOutput = vi.fn<(text: string) => void>();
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
  onOutput,
};

function pretendProgram() {
  let show: (text: string) => void = () => undefined;
  let end: () => void = () => undefined;
  const program = {
    pid: 42,
    write: vi.fn(),
    resize: vi.fn(),
    onData: (listener: typeof show) => (show = listener),
    onExit: (listener: typeof end) => (end = listener),
  };
  spawn.mockReturnValue(program);
  const events = {
    show: (text: string) => {
      show(text);
    },
    end: () => {
      end();
    },
  };
  return { program, ...events };
}

beforeEach(() => {
  setPlatform('win32');
});
afterEach(() => {
  setPlatform(realPlatform);
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it('starts Claude Code without names, texts or the key on the command line', async () => {
  vi.stubEnv('GITHUB_TOKEN', 'pretend');
  const { end } = pretendProgram();
  const terminal = await openTerminal(options, process.execPath);
  const [program, list = [], settings] = spawn.mock.lastCall ?? [];
  const command = list.join(' ');
  const environment = settings?.env ?? {};
  const key = environment['DALANG_TERMINAL_KEY'] ?? '';
  expect(program).toBe(process.execPath);
  expect(command).toContain('--resume a1b2-c3');
  expect(command).toContain('--tools Read');
  expect(command).not.toMatch(/you|Shop|PATH%/);
  expect(settings?.cwd).toBe(options.folder);
  expect(Object.values(environment)).not.toContain('pretend');

  const files = join(list[list.indexOf('--settings') + 1] ?? '', '..');
  const written = readdirSync(files).map((name) => readFileSync(join(files, name), 'utf8'));
  expect(written.join()).toContain('You lead "Shop"');
  expect(key.length).toBeGreaterThan(40);
  expect(written.join() + command).not.toContain(key);

  end();
  await terminal.closed;
  expect(existsSync(files)).toBe(false);
});

it('passes on what is shown and typed, until the program ends', async () => {
  const { program, show, end } = pretendProgram();
  const terminal = await openTerminal(options, process.execPath);
  show('\x1b[1t\x1b[c');
  expect(program.write).toHaveBeenCalledExactlyOnceWith('\x1b[?1;2c');
  show('Hello');
  show('\x1b[c');
  expect(onOutput.mock.calls.flat()).toEqual(['\x1b[1t', 'Hello', '\x1b[c']);

  terminal.write('Hi');
  terminal.resize({ columns: 100, rows: 30 });
  expect(program.write).toHaveBeenLastCalledWith('Hi');
  expect(program.resize).toHaveBeenCalledExactlyOnceWith(100, 30);
  terminal.close();
  expect(endTree).toHaveBeenCalledExactlyOnceWith(program);
  end();
  terminal.write('Too late');
  terminal.resize({ columns: 1, rows: 1 });
  terminal.close();
  expect(program.write).toHaveBeenCalledTimes(2);
  expect(program.resize).toHaveBeenCalledOnce();
  expect(endTree).toHaveBeenCalledOnce();
});

it('says what is missing', async () => {
  spawn.mockImplementation(() => {
    throw new Error('File not found');
  });
  await expect(openTerminal(options, process.execPath)).rejects.toThrow('no_terminal');
  await expect(openTerminal(options, '/nowhere/claude.exe')).rejects.toThrow('no_claude');
  setPlatform('linux');
  await expect(openTerminal(options, process.execPath)).rejects.toThrow('no_terminal');
});
