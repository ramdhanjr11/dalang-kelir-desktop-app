import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createBranches, createWorkspaces } from '../../src/main/modules/agents';
import { runGit } from '../../src/main/platform/git';

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });
let root: string;

async function createComputer(name: string) {
  const project = join(root, name);
  await runGit(root, 'clone', '--quiet', join(root, 'remote.git'), project);
  await runGit(project, 'config', 'user.name', 'Test');
  await runGit(project, 'config', 'user.email', 'test@example.com');
  const worktrees = join(root, `${name}-worktrees`);
  const workspaces = createWorkspaces(worktrees);
  const branches = createBranches(worktrees);
  const open = () => workspaces.prepare(project, 'one');
  const write = async (text: string) => {
    writeFileSync(join(await open(), 'a.txt'), text);
  };
  const read = async () => readFileSync(join(await open(), 'a.txt'), 'utf8');
  return { project, workspaces, branches, open, write, read };
}
type Computer = Awaited<ReturnType<typeof createComputer>>;
let desk: Computer;
let laptop: Computer;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'dalang-kelir-move-'));
  await runGit(root, 'init', '--quiet', '--bare', '--initial-branch=main', 'remote.git');
  desk = await createComputer('desk');
  writeFileSync(join(desk.project, 'a.txt'), 'first');
  await runGit(desk.project, 'add', '--all');
  await runGit(desk.project, 'commit', '--quiet', '--message', 'First');
  await runGit(desk.project, 'push', '--quiet', 'origin', 'HEAD:refs/heads/main');
  laptop = await createComputer('laptop');
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

it('brings unfinished work to another computer and back', async () => {
  await desk.write('half');
  expect(await desk.branches.listUnsent(desk.project)).toEqual(['one']);
  expect(await desk.branches.send(desk.project)).toEqual(['one']);
  expect(await desk.branches.listUnsent(desk.project)).toEqual([]);
  await laptop.branches.fetch(laptop.project, ['one']);
  expect(await laptop.read()).toBe('half');
  await laptop.write('more');
  await laptop.branches.send(laptop.project);
  await desk.branches.fetch(desk.project, ['one']);
  expect(await desk.read()).toBe('more');
});

it('keeps work that was left behind on a branch of its own', async () => {
  await desk.write('sent');
  await desk.branches.send(desk.project);
  await desk.write('left behind');
  await laptop.branches.fetch(laptop.project, []);
  await laptop.write('went on');
  await laptop.branches.send(laptop.project);
  await desk.branches.fetch(desk.project, []);
  expect(await desk.read()).toBe('went on');
  const kept = await runGit(
    desk.project,
    'branch',
    '--list',
    '--format=%(refname)',
    'dalang-kept/*',
  );
  expect(await runGit(desk.project, 'show', `${kept}:a.txt`)).toBe('left behind');
});

it('does not touch work that is only here when nothing newer came', async () => {
  await desk.write('sent');
  await desk.branches.send(desk.project);
  await desk.write('newer here');
  await desk.branches.fetch(desk.project, []);
  expect(await desk.read()).toBe('newer here');
});

it('sees changes of the user but never pushes them', async () => {
  expect(await desk.branches.hasOwnWork(desk.project)).toBe(false);
  writeFileSync(join(desk.project, 'mine.txt'), 'x');
  expect(await desk.branches.hasOwnWork(desk.project)).toBe(true);
  await runGit(desk.project, 'add', '--all');
  await runGit(desk.project, 'commit', '--quiet', '--message', 'Mine');
  expect(await desk.branches.hasOwnWork(desk.project)).toBe(true);
  expect(await desk.branches.send(desk.project)).toEqual([]);
});

it('says when the work cannot be pushed or fetched', async () => {
  await desk.write('half');
  await runGit(desk.project, 'remote', 'set-url', 'origin', join(root, 'gone.git'));
  await expect(desk.branches.send(desk.project)).rejects.toThrow('push_failed');
  await expect(desk.branches.fetch(desk.project, [])).rejects.toThrow('fetch_failed');
  await expect(laptop.branches.fetch(laptop.project, ['one'])).rejects.toThrow('other_repository');
});

it('has nothing to do in a folder without a repository', async () => {
  const folder = join(root, 'plain');
  mkdirSync(folder);
  // The temporary folder could itself be inside a repository.
  vi.stubEnv('GIT_CEILING_DIRECTORIES', root);
  expect(await desk.branches.send(folder)).toEqual([]);
  expect(await desk.branches.hasOwnWork(folder)).toBe(false);
  vi.unstubAllEnvs();
});
