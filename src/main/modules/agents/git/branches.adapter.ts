import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { findRemote, runGit } from '../../../platform/git';
import { Refusal } from '../../../refusal';
import { branchOf, saveFolder } from './workspaces.adapter';

const OWN = branchOf('');

/** The work of agents on its way between computers. Each task has its own branch. */
export interface Branches {
  /** The tasks with work that is not at the remote. */
  listUnsent: (projectFolder: string) => Promise<string[]>;
  /** Whether the user has changes or commits in the project that are only here. */
  hasOwnWork: (projectFolder: string) => Promise<boolean>;
  /** Commits and pushes what is unsent, each to its own branch. Never forces. */
  send: (projectFolder: string) => Promise<string[]>;
  /** Gets what another computer sent. Refuses a folder that knows none of these tasks. */
  fetch: (projectFolder: string, expected: readonly string[]) => Promise<void>;
}

const lines = (output: string): string[] => output.split('\n').filter(Boolean);
const isYes = (check: Promise<string>): Promise<boolean> =>
  check.then(
    () => true,
    () => false,
  );

async function listTasks(folder: string, place: string): Promise<string[]> {
  const prefix = `${place}/${OWN}`;
  const found = await runGit(folder, 'for-each-ref', '--format=%(refname)', prefix);
  return lines(found).map((name) => name.slice(prefix.length));
}

/** Commits that no branch at the remote has, as far as this computer knows. */
const countUnsent = async (folder: string, commit: string) =>
  Number(await runGit(folder, 'rev-list', '--count', commit, '--not', '--remotes=origin'));

const hasChanges = async (folder: string) =>
  (await runGit(folder, '--no-optional-locks', 'status', '--porcelain')) !== '';

/** Brings one task to what is at the remote. Work that is only here gets a branch of its own. */
async function update(projectFolder: string, taskId: string, worktree: string): Promise<void> {
  const branch = branchOf(taskId);
  const remote = `refs/remotes/origin/${branch}`;
  const local = `refs/heads/${branch}`;
  if (!(await isYes(runGit(projectFolder, 'rev-parse', '--verify', local)))) return;
  const hasFolder = existsSync(worktree);
  if (hasFolder) await saveFolder(worktree, 'Unfinished work');
  if (await isYes(runGit(projectFolder, 'merge-base', '--is-ancestor', remote, local))) return;
  if (!(await isYes(runGit(projectFolder, 'merge-base', '--is-ancestor', local, remote)))) {
    const commit = await runGit(projectFolder, 'rev-parse', '--short', local);
    await runGit(projectFolder, 'branch', '--force', `dalang-kept/${taskId}-${commit}`, local);
  }
  if (hasFolder) await runGit(worktree, 'reset', '--quiet', '--hard', remote);
  else await runGit(projectFolder, 'branch', '--force', '--no-track', branch, remote);
}

async function listUnsent(root: string, projectFolder: string): Promise<string[]> {
  // A folder without a repository never had agents.
  const tasks = await listTasks(projectFolder, 'refs/heads').catch((): string[] => []);
  const unsent: string[] = [];
  for (const taskId of tasks) {
    const worktree = join(root, taskId);
    const isOpen = existsSync(worktree) && (await hasChanges(worktree));
    if (isOpen || (await countUnsent(projectFolder, `refs/heads/${branchOf(taskId)}`)) > 0) {
      unsent.push(taskId);
    }
  }
  return unsent;
}

async function send(root: string, projectFolder: string): Promise<string[]> {
  const unsent = await listUnsent(root, projectFolder);
  try {
    for (const taskId of unsent) {
      const worktree = join(root, taskId);
      if (existsSync(worktree)) await saveFolder(worktree, 'Unfinished work');
      const branch = `refs/heads/${branchOf(taskId)}`;
      await runGit(projectFolder, 'push', '--quiet', 'origin', `${branch}:${branch}`);
    }
  } catch {
    // The reason can hold an address with a password, so it is not logged.
    throw new Refusal('push_failed');
  }
  return unsent;
}

/** `root` is where the folders of the tasks are. */
export function createBranches(root: string): Branches {
  return {
    listUnsent: (projectFolder) => listUnsent(root, projectFolder),
    send: (projectFolder) => send(root, projectFolder),
    hasOwnWork: async (projectFolder) => {
      try {
        return (await hasChanges(projectFolder)) || (await countUnsent(projectFolder, 'HEAD')) > 0;
      } catch {
        return false;
      }
    },
    fetch: async (projectFolder, expected) => {
      if (await findRemote(projectFolder)) {
        const refs = `+refs/heads/${OWN}*:refs/remotes/origin/${OWN}*`;
        const isFetched = await isYes(runGit(projectFolder, 'fetch', '--quiet', 'origin', refs));
        if (!isFetched) throw new Refusal('fetch_failed');
      }
      const found = await listTasks(projectFolder, 'refs/remotes/origin').catch((): string[] => []);
      if (expected.length > 0 && !expected.some((taskId) => found.includes(taskId))) {
        throw new Refusal('other_repository');
      }
      for (const taskId of found) await update(projectFolder, taskId, join(root, taskId));
    },
  };
}
