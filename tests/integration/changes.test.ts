import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createChanges, createWorkspaces } from '../../src/main/modules/agents';
import { runGit } from '../../src/main/platform/git';

let root: string;
let project: string;
let folder: string;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'dalang-kelir-changes-'));
  project = join(root, 'project');
  mkdirSync(project);
  const lines = Array.from({ length: 40 }, (_, index) => `line ${String(index + 1)}`);
  writeFileSync(join(project, 'long.txt'), lines.join('\n'));
  writeFileSync(join(project, 'old.txt'), 'old\n');
  await runGit(project, 'init', '--quiet');
  await runGit(project, 'config', 'user.name', 'Test');
  await runGit(project, 'config', 'user.email', 'test@example.com');
  await runGit(project, 'config', 'core.autocrlf', 'false');
  await runGit(project, 'add', '--all');
  await runGit(project, 'commit', '--quiet', '--message', 'First');
  folder = await createWorkspaces(join(root, 'worktrees')).prepare(project, 'one');
  lines[29] = 'changed';
  writeFileSync(join(folder, 'long.txt'), lines.join('\n'));
  rmSync(join(folder, 'old.txt'));
  writeFileSync(join(folder, 'with space é.txt'), 'one\ntwo\n');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

const changes = () => createChanges(join(root, 'worktrees'));
const expected = [
  { path: 'long.txt', added: 1, removed: 1 },
  { path: 'old.txt', added: 0, removed: 1 },
  { path: 'with space é.txt', added: 2, removed: 0 },
];

it('lists the same changes before and after they are saved', { timeout: 20_000 }, async () => {
  expect(await changes().list(project, 'one')).toEqual(expected);
  await createWorkspaces(join(root, 'worktrees')).save(folder, 'Work');
  expect(await changes().list(project, 'one')).toEqual(expected);
});

it('does not count what happened in the project meanwhile', { timeout: 20_000 }, async () => {
  writeFileSync(join(project, 'other.txt'), 'x');
  await runGit(project, 'add', '--all');
  await runGit(project, 'commit', '--quiet', '--message', 'Second');
  expect(await changes().list(project, 'one')).toEqual(expected);
});

it('shows a change with its line numbers', { timeout: 20_000 }, async () => {
  const { lines, isCut } = await changes().read(project, 'one', 'long.txt');
  expect(isCut).toBe(false);
  expect(lines.slice(0, 6)).toEqual([
    { kind: 'gap', text: '' },
    { kind: 'same', number: 27, text: 'line 27' },
    { kind: 'same', number: 28, text: 'line 28' },
    { kind: 'same', number: 29, text: 'line 29' },
    { kind: 'removed', number: 30, text: 'line 30' },
    { kind: 'added', number: 30, text: 'changed' },
  ]);
});

it('shows new, deleted and binary files', { timeout: 20_000 }, async () => {
  writeFileSync(join(folder, 'image.bin'), Buffer.from([1, 0, 2]));
  const read = async (path: string) => (await changes().read(project, 'one', path)).lines;
  expect(await read('with space é.txt')).toEqual([
    { kind: 'added', number: 1, text: 'one' },
    { kind: 'added', number: 2, text: 'two' },
  ]);
  expect(await read('old.txt')).toEqual([{ kind: 'removed', number: 1, text: 'old' }]);
  expect(await read('image.bin')).toEqual([]);
});

it('cuts a very large change', { timeout: 20_000 }, async () => {
  writeFileSync(join(folder, 'large.txt'), 'x\n'.repeat(6_000));
  const { lines, isCut } = await changes().read(project, 'one', 'large.txt');
  expect(lines).toHaveLength(5_000);
  expect(isCut).toBe(true);
});

it('has nothing to show before a task has a folder', async () => {
  expect(await changes().list(project, 'two')).toEqual([]);
});

it('shows the start of a very large change', { timeout: 40_000 }, async () => {
  const line = `${'x'.repeat(99)}\n`;
  writeFileSync(join(folder, 'long.txt'), line.repeat(300_000));
  writeFileSync(join(folder, 'new.txt'), line.repeat(60_000));
  for (const [path, added] of [
    ['long.txt', 300_000],
    ['new.txt', 60_000],
  ] as const) {
    const { lines, isCut } = await changes().read(project, 'one', path);
    expect(isCut).toBe(true);
    expect(lines).toHaveLength(5_000);
    expect(lines.at(-1)).toMatchObject({ kind: 'added', text: 'x'.repeat(99) });
    expect(await changes().list(project, 'one')).toContainEqual(
      expect.objectContaining({ path, added }),
    );
  }
});
