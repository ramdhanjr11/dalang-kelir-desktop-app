import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createWorkspaces, type Workspaces } from '../../src/main/modules/agents';
import { checkFileTool } from '../../src/main/modules/agents/file-policy';
import { runGit } from '../../src/main/platform/git';

let root: string;
let project: string;
let workspaces: Workspaces;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'dalang-kelir-git-'));
  project = join(root, 'project');
  mkdirSync(join(project, 'app'), { recursive: true });
  writeFileSync(join(project, 'app', 'a.txt'), 'first');
  await runGit(project, 'init', '--quiet');
  await runGit(project, 'config', 'user.name', 'Test');
  await runGit(project, 'config', 'user.email', 'test@example.com');
  await runGit(project, 'add', '--all');
  await runGit(project, 'commit', '--quiet', '--message', 'First');
  workspaces = createWorkspaces(join(root, 'worktrees'));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

it('keeps two tasks and the project apart', { timeout: 20_000 }, async () => {
  const [one, two] = await Promise.all([
    workspaces.prepare(project, 'one'),
    workspaces.prepare(project, 'two'),
  ]);
  writeFileSync(join(one, 'app', 'a.txt'), 'changed');
  await workspaces.save(one, 'Change a');
  expect(readFileSync(join(two, 'app', 'a.txt'), 'utf8')).toBe('first');
  expect(readFileSync(join(project, 'app', 'a.txt'), 'utf8')).toBe('first');
  expect(await runGit(project, 'show', 'dalang/one:app/a.txt')).toBe('changed');
  expect(await runGit(project, 'status', '--porcelain')).toBe('');
});

it(
  'gives a task the same folder again, with its unfinished work',
  { timeout: 20_000 },
  async () => {
    const folder = await workspaces.prepare(project, 'one');
    writeFileSync(join(folder, 'draft.txt'), 'half');
    expect(await workspaces.prepare(project, 'one')).toBe(folder);
    expect(readFileSync(join(folder, 'draft.txt'), 'utf8')).toBe('half');
  },
);

it('works in the same part of the repository as the project', { timeout: 20_000 }, async () => {
  const folder = await workspaces.prepare(join(project, 'app'), 'one');
  expect(readFileSync(join(folder, 'a.txt'), 'utf8')).toBe('first');
});

it('refuses a folder without a repository', async () => {
  await expect(workspaces.prepare(root, 'one')).rejects.toThrow('no_repository');
});

it('never runs a hook that an agent could have written', { timeout: 20_000 }, async () => {
  const hook = join(project, '.git', 'hooks', 'pre-commit');
  writeFileSync(hook, '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  const folder = await workspaces.prepare(project, 'one');
  writeFileSync(join(folder, 'new.txt'), 'x');
  await workspaces.save(folder, 'Add new');
  expect(await runGit(project, 'show', 'dalang/one:new.txt')).toBe('x');
});

it('keeps file tools inside the task and away from secrets', () => {
  const link = join(project, 'link');
  // A junction needs no special rights on Windows. Elsewhere the kind is ignored.
  symlinkSync(root, link, 'junction');
  const isAllowed = (tool: string, input: Record<string, unknown>) =>
    checkFileTool(project, { tool, input }).allowed;
  const write = (path: string) => isAllowed('Write', { file_path: path });

  expect(write(join(project, 'app', 'new', 'b.txt'))).toBe(true);
  expect(write('app/a.txt')).toBe(true);
  expect(isAllowed('Grep', { pattern: 'x' })).toBe(true);
  expect(write(join(root, 'outside.txt'))).toBe(false);
  expect(write(`${project}-other/a.txt`)).toBe(false);
  expect(write('../outside.txt')).toBe(false);
  expect(write('link/outside.txt')).toBe(false);
  for (const name of ['.git', '.git/config', '.GIT/config', '.git./config', '.env', '.env.local']) {
    expect(write(name), name).toBe(false);
  }
  expect(write('.env::$DATA')).toBe(false);
  expect(isAllowed('Read', {})).toBe(false);
  expect(isAllowed('Bash', { command: 'echo' })).toBe(false);
});

it('follows a project folder that was moved', { timeout: 20_000 }, async () => {
  const folder = await workspaces.prepare(project, 'one');
  writeFileSync(join(folder, 'draft.txt'), 'half');
  const moved = join(root, 'moved');
  renameSync(project, moved);
  await workspaces.follow(moved, { needed: ['one'], finished: ['never-started'] });
  expect(await workspaces.prepare(moved, 'one')).toBe(folder);
  await workspaces.save(folder, 'Half done');
  expect(await runGit(moved, 'show', 'dalang/one:draft.txt')).toBe('half');
});

it('refuses another repository while a task needs its work', { timeout: 20_000 }, async () => {
  await workspaces.prepare(project, 'one');
  const other = join(root, 'other');
  mkdirSync(other);
  await runGit(other, 'init', '--quiet');
  await runGit(other, 'config', 'user.name', 'Test');
  await runGit(other, 'config', 'user.email', 'test@example.com');
  await runGit(other, 'commit', '--quiet', '--allow-empty', '--message', 'First');
  await expect(workspaces.follow(other, { needed: ['one'], finished: [] })).rejects.toThrow(
    'work_elsewhere',
  );
  await workspaces.follow(other, { needed: [], finished: ['one'] });
});
