import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  prepareCommand,
  prepareDelete,
  preparePush,
} from '../../src/main/modules/agents/tools/prepare-actions';
import { runGit } from '../../src/main/platform/git';

let root: string;
let folder: string;
let signal: AbortSignal;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'dalang-kelir-action-'));
  folder = join(root, 'project');
  mkdirSync(folder);
  signal = new AbortController().signal;
  await runGit(folder, 'init', '--quiet');
  await runGit(folder, 'config', 'user.name', 'Test');
  await runGit(folder, 'config', 'user.email', 'test@example.com');
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

const commit = async (text: string) => {
  writeFileSync(join(folder, 'a.txt'), text);
  await runGit(folder, 'add', '--all');
  await runGit(folder, 'commit', '--quiet', '--message', text);
};

it('runs a command in the folder and reports how it ended', async () => {
  writeFileSync(join(folder, 'fail.js'), 'console.log(process.cwd()); process.exit(3)');
  const result = await prepareCommand(folder, 'node fail.js', 'why').run(signal);
  expect(result).toMatchObject({ isOk: false, result: 'Exit code 3' });
  expect(result.text).toContain('project');
});

it('keeps keys of this computer away from a command', async () => {
  vi.stubEnv('GITHUB_TOKEN', 'very-secret');
  writeFileSync(join(folder, 'env.js'), 'console.log(process.env.GITHUB_TOKEN)');
  const { text } = await prepareCommand(folder, 'node env.js', 'why').run(signal);
  expect(text).toContain('undefined');
});

it('ends a command and everything it started when the agent stops', async () => {
  const file = join(folder, 'alive.txt');
  const code = `setInterval(() => require('fs').writeFileSync('alive.txt', String(Date.now())), 50)`;
  writeFileSync(join(folder, 'loop.js'), code);
  const controller = new AbortController();
  const running = prepareCommand(folder, 'node loop.js', 'why').run(controller.signal);
  await vi.waitFor(() => {
    expect(existsSync(file)).toBe(true);
  }, 5_000);
  controller.abort();
  expect((await running).isOk).toBe(false);
  rmSync(file, { force: true });
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(existsSync(file)).toBe(false);
});

it('refuses a command that could look different from what it does', () => {
  for (const command of ['echo a\necho b', 'echo \u202egnp', 'echo a\u200bb']) {
    expect(() => prepareCommand(folder, command, 'why')).toThrow('one line');
  }
});

it('deletes one file inside the folder and nothing else', async () => {
  const outside = join(root, 'keep.txt');
  writeFileSync(outside, 'x');
  await commit('first');
  for (const path of ['../keep.txt', '.git/config', '.', 'missing.txt']) {
    await expect(prepareDelete(folder, path, 'why'), path).rejects.toThrow();
  }
  const action = await prepareDelete(folder, 'a.txt', 'why');
  expect(existsSync(join(folder, 'a.txt'))).toBe(true);
  await action.run(signal);
  expect(existsSync(join(folder, 'a.txt'))).toBe(false);
  expect(existsSync(outside)).toBe(true);
});

it('pushes exactly the commit that was shown', { timeout: 20_000 }, async () => {
  const remote = join(root, 'remote.git');
  await runGit(root, 'init', '--quiet', '--bare', remote);
  await runGit(folder, 'remote', 'add', 'origin', remote);
  await commit('shown');
  const shown = await runGit(folder, 'rev-parse', 'HEAD');
  const action = await preparePush(folder, 'dalang/one', 'why');
  expect(action.command).toContain(shown);

  await commit('added later');
  expect(await action.run(signal)).toMatchObject({ isOk: true });
  expect(await runGit(remote, 'rev-parse', 'refs/heads/dalang/one')).toBe(shown);

  await runGit(folder, 'remote', 'set-url', 'origin', join(root, 'other.git'));
  expect(await action.run(signal)).toMatchObject({ isOk: false, result: 'The address changed' });
});

it('hides a password in the address', { timeout: 20_000 }, async () => {
  await commit('first');
  await runGit(folder, 'remote', 'add', 'origin', 'https://me:hunter2@example.com/a.git');
  expect((await preparePush(folder, 'dalang/one', 'why')).target).not.toContain('hunter2');
});
