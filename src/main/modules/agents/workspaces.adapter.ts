import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { runGit } from '../../platform/git';
import { Refusal } from '../../refusal';

export interface Workspaces {
  /** Gives the task its own copy of the project, or the one it already has. */
  prepare: (projectFolder: string, taskId: string) => Promise<string>;
  /** Keeps the finished work as a commit on the branch of the task. Nothing is pushed. */
  save: (folder: string, message: string) => Promise<void>;
}

export const branchOf = (taskId: string): string => `dalang/${taskId}`;

/** Where the project is inside its repository. Agents need a repository with a commit. */
async function findPrefix(projectFolder: string): Promise<string> {
  try {
    await runGit(projectFolder, 'rev-parse', '--verify', 'HEAD');
    return await runGit(projectFolder, 'rev-parse', '--show-prefix');
  } catch {
    throw new Refusal('no_repository');
  }
}

/** Commits everything in the folder, if there is anything. */
export async function saveFolder(folder: string, message: string): Promise<void> {
  await runGit(folder, 'add', '--all');
  if (!(await runGit(folder, 'status', '--porcelain'))) return;
  await runGit(folder, 'commit', '--quiet', '--no-gpg-sign', '--message', message);
}

/** Work that came from another computer, or else what the project looks like now. */
async function findStart(projectFolder: string, branch: string): Promise<string> {
  const remote = `refs/remotes/origin/${branch}`;
  return (await runGit(projectFolder, 'for-each-ref', '--format=%(refname)', remote)) || 'HEAD';
}

/** Each task works in a Git worktree in `root`, so agents never touch each other's files. */
export function createWorkspaces(root: string): Workspaces {
  return {
    prepare: async (projectFolder, taskId) => {
      const prefix = await findPrefix(projectFolder);
      const path = join(root, taskId);
      if (!existsSync(path)) {
        mkdirSync(root, { recursive: true });
        const branch = branchOf(taskId);
        await runGit(projectFolder, 'worktree', 'prune');
        const isKnown = await runGit(projectFolder, 'branch', '--list', branch);
        const start = isKnown ? '' : await findStart(projectFolder, branch);
        const target = start ? ['--no-track', '-b', branch, path, start] : [path, branch];
        await runGit(projectFolder, 'worktree', 'add', ...target);
      }
      return join(path, prefix);
    },
    save: saveFolder,
  };
}
