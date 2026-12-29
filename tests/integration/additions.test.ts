import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAdditions, createWorkspaces } from '../../src/main/modules/agents';
import { runGit } from '../../src/main/platform/git';

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

let root: string;
let project: string;
let copies: string;
const write = (folder: string, name: string, text: string) => {
  writeFileSync(join(folder, name), text);
};
const read = (name: string) => readFileSync(join(project, name), 'utf8').replaceAll('\r', '');
const commitAll = async (message: string) => {
  await runGit(project, 'add', '--all');
  await runGit(project, 'commit', '--quiet', '--message', message);
};

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'dalang-kelir-add-'));
  [project, copies] = [join(root, 'project'), join(root, 'copies')];
  mkdirSync(project);
  await runGit(project, 'init', '--quiet', '--initial-branch=main');
  await runGit(project, 'config', 'user.name', 'Test');
  await runGit(project, 'config', 'user.email', 'test@example.com');
  write(project, 'a.txt', 'first\n');
  write(project, 'b.txt', 'first\n');
  write(project, '.gitignore', 'packages\n.env\n');
  await commitAll('First');
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

/** Finished work that changes a.txt. */
async function finish(taskId = 'one', before?: string): Promise<string> {
  const workspaces = createWorkspaces(copies);
  const copy = await workspaces.prepare(project, taskId, before);
  write(copy, 'a.txt', `by ${taskId}\n`);
  await workspaces.save(copy, 'Work');
  return copy;
}
const check = (taskId = 'one') => createAdditions(copies).check(project, taskId);
async function add(taskId = 'one') {
  const commit = await runGit(project, 'rev-parse', `dalang/${taskId}`);
  return createAdditions(copies).add(project, { taskId, commit, title: 'Change a' });
}
const head = () => runGit(project, 'rev-parse', 'HEAD');

it('adds the work as one step and removes the copy, but not the branch', async () => {
  const copy = await finish();
  write(project, 'c.txt', 'later\n');
  await commitAll('Later');
  expect(await check()).toMatchObject({ status: 'ready', target: 'main' });
  expect(read('a.txt')).toBe('first\n');
  expect(await add()).toEqual({ target: 'main', isCopyKept: false });
  expect([read('a.txt'), read('c.txt')]).toEqual(['by one\n', 'later\n']);
  expect(await runGit(project, 'log', '--first-parent', '--format=%s')).toBe(
    'Change a\nLater\nFirst',
  );
  expect(await runGit(project, 'status', '--porcelain')).toBe('');
  expect([existsSync(copy), readdirSync(copies)]).toEqual([false, []]);
  expect(await runGit(project, 'branch', '--list', 'dalang/one')).not.toBe('');
  expect(await check()).toEqual({ status: 'added' });
});

it('explains a conflict and changes nothing', async () => {
  const copy = await finish();
  write(project, 'a.txt', 'mine\n');
  await commitAll('Mine');
  const before = await head();
  expect(await check()).toMatchObject({ status: 'conflict', files: ['a.txt'], target: 'main' });
  await expect(add()).rejects.toThrow('work_changed');
  expect([await head(), read('a.txt')]).toEqual([before, 'mine\n']);
  expect(await runGit(project, 'status', '--porcelain')).toBe('');
  expect(existsSync(copy)).toBe(true);
});

it('never writes over what the user has not saved', async () => {
  const copy = await finish();
  write(project, 'b.txt', 'draft\n');
  write(project, 'a.txt', 'draft\n');
  // Also not when the settings of the user would put it away.
  await runGit(project, 'config', 'merge.autoStash', 'true');
  const before = await head();
  await expect(add()).rejects.toThrow('project_in_the_way');
  expect([await head(), read('a.txt'), read('b.txt')]).toEqual([before, 'draft\n', 'draft\n']);
  expect(existsSync(copy)).toBe(true);
  write(project, 'a.txt', 'first\n');
  await add();
  expect([read('a.txt'), read('b.txt')]).toEqual(['by one\n', 'draft\n']);
});

it('never writes over a file that Git ignores', async () => {
  const copy = await finish();
  write(copy, '.env', 'from the agent');
  await runGit(copy, 'add', '--force', '.env');
  await runGit(copy, 'commit', '--quiet', '--message', 'Settings');
  write(project, '.env', 'mine');
  await expect(add()).rejects.toThrow('project_in_the_way');
  expect([read('.env'), read('a.txt')]).toEqual(['mine', 'first\n']);
});

it('adds only what was looked at, and saves what came later', async () => {
  const copy = await finish();
  write(copy, 'new.txt', 'by hand');
  await expect(add()).rejects.toThrow('work_changed');
  expect(existsSync(join(project, 'new.txt'))).toBe(false);
  expect(await runGit(copy, 'status', '--porcelain')).toBe('');
  const old = { taskId: 'one', commit: await head(), title: 'Old' };
  await expect(createAdditions(copies).add(project, old)).rejects.toThrow('work_changed');
  await add();
  expect(read('new.txt')).toBe('by hand');
});

it('keeps a copy with secret files, and never follows a link out of it', async () => {
  const kept = await finish('one');
  write(kept, '.env', 'KEY=1');
  expect(await add('one')).toMatchObject({ isCopyKept: true });
  expect(readFileSync(join(kept, '.env'), 'utf8')).toBe('KEY=1');
  const linked = await finish('two');
  const outside = join(root, 'outside');
  mkdirSync(outside);
  write(outside, 'keep.txt', 'x');
  symlinkSync(outside, join(linked, 'packages'), 'junction');
  expect(await add('two')).toMatchObject({ isCopyKept: false });
  expect(readdirSync(outside)).toEqual(['keep.txt']);
});

it('needs a branch and a copy', async () => {
  expect(await check('unknown')).toEqual({ status: 'none' });
  await finish();
  await runGit(project, 'checkout', '--quiet', '--detach');
  expect(await check()).toEqual({ status: 'no_branch' });
  await expect(add()).rejects.toThrow('work_changed');
});

it('starts a waiting task from the work before it', async () => {
  await finish('one');
  const copy = await createWorkspaces(copies).prepare(project, 'two', 'one');
  expect(readFileSync(join(copy, 'a.txt'), 'utf8').trim()).toBe('by one');
  await add('one');
  write(project, 'later.txt', 'x');
  await commitAll('Later');
  const next = await createWorkspaces(copies).prepare(project, 'three', 'one');
  expect(existsSync(join(next, 'later.txt'))).toBe(true);
});
