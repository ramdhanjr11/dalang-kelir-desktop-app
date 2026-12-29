import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  createAdditions,
  createBranches,
  createChanges,
  createWorkspaces,
} from '../../src/main/modules/agents';
import { runGit } from '../../src/main/platform/git';

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

const names = ['a.txt', 'b.txt', 'c.txt'];
let root: string;
let project: string;
let copies: string;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'dalang-kelir-copy-'));
  [project, copies] = [join(root, 'project'), join(root, 'copies')];
  mkdirSync(project);
  await runGit(project, 'init', '--quiet', '--initial-branch=main');
  await runGit(project, 'config', 'user.name', 'Test');
  await runGit(project, 'config', 'user.email', 'test@example.com');
  for (const name of names) writeFileSync(join(project, name), 'first');
  await runGit(project, 'add', '--all');
  await runGit(project, 'commit', '--quiet', '--message', 'First');
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

/** What is left when the computer stops while Git makes a copy. */
async function interrupt(taskId: string): Promise<string> {
  const copy = join(copies, taskId);
  mkdirSync(copies, { recursive: true });
  const options = ['--no-checkout', '--lock', '-b', `dalang/${taskId}`];
  await runGit(project, 'worktree', 'add', ...options, copy);
  writeFileSync(join(copy, 'a.txt'), 'first');
  writeFileSync(join(project, '.git', 'worktrees', taskId, 'index.lock'), '');
  writeFileSync(`${copy}.unfinished`, '');
  return copy;
}
const listFiles = (folder: string) => readdirSync(folder).filter((name) => name !== '.git');

it('makes an interrupted copy again, so no file is taken for a deleted one', async () => {
  const copy = await interrupt('one');
  const workspaces = createWorkspaces(copies);
  expect(await workspaces.prepare(project, 'one')).toBe(copy);
  expect(listFiles(copy)).toEqual(names);
  writeFileSync(join(copy, 'new.txt'), 'work');
  await workspaces.save(copy, 'Work');

  const additions = createAdditions(copies);
  const commit = await runGit(project, 'rev-parse', 'dalang/one');
  await additions.add(project, { taskId: 'one', commit, title: 'Work' });
  expect(listFiles(project)).toEqual([...names, 'new.txt']);
});

it('shows, adds and sends nothing of an interrupted copy', async () => {
  await interrupt('one');
  expect(await createChanges(copies).list(project, 'one')).toEqual([]);
  expect(await createBranches(copies).listUnsent(project)).toEqual(['one']);
  await runGit(project, 'remote', 'add', 'origin', project);
  await createBranches(copies)
    .send(project)
    .catch(() => undefined);
  const files = await runGit(project, 'ls-tree', '--name-only', 'dalang/one');
  expect(files.split('\n')).toEqual(names);
});

it('leaves nothing behind when Git fails halfway, and works the next time', async () => {
  writeFileSync(join(project, '.gitattributes'), 'c.txt filter=broken');
  await runGit(project, 'add', '--all');
  await runGit(project, 'commit', '--quiet', '--message', 'Filter');
  await runGit(project, 'config', 'filter.broken.smudge', 'false');
  await runGit(project, 'config', 'filter.broken.required', 'true');
  const workspaces = createWorkspaces(copies);
  await expect(workspaces.prepare(project, 'one')).rejects.toThrow();
  expect(readdirSync(copies)).toEqual([]);

  await runGit(project, 'config', '--remove-section', 'filter.broken');
  const copy = await workspaces.prepare(project, 'one');
  expect(listFiles(copy)).toEqual(['.gitattributes', ...names]);
});

it('makes only one copy when two ask for it at once', async () => {
  const workspaces = createWorkspaces(copies);
  const [one, other] = await Promise.all([
    workspaces.prepare(project, 'one'),
    workspaces.prepare(project, 'one'),
  ]);
  expect(one).toBe(other);
  expect(readFileSync(join(one, 'c.txt'), 'utf8')).toBe('first');
  expect(existsSync(`${one}.unfinished`)).toBe(false);
});
