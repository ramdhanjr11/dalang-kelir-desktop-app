import { join } from 'node:path';
import { runGit } from '../../../platform/git';
import { Refusal } from '../../../refusal';
import { checkRepository } from '../../../platform/repository';
import { shareRunning } from '../../../platform/share-running';
import { hasCopy, makeCopy } from './make-copy';

export interface Workspaces {
  /**
   * Gives the task its own copy of the project, or the one it already has. A new copy also has
   * the work of the task before it, even if that is not in the project yet.
   */
  prepare: (projectFolder: string, taskId: string, before?: string) => Promise<string>;
  /**
   * Connects the copies of tasks with a project folder that is somewhere else now. Refuses a
   * folder that does not know the work of a task that still needs it.
   */
  follow: (
    projectFolder: string,
    taskIds: { needed: string[]; finished: string[] },
  ) => Promise<void>;
  /** Keeps the finished work as a commit on the branch of the task. Nothing is pushed. */
  save: (folder: string, message: string) => Promise<void>;
}

export const branchOf = (taskId: string): string => `dalang/${taskId}`;

/** Commits everything in the folder, if there is anything. */
export async function saveFolder(folder: string, message: string): Promise<void> {
  await runGit(folder, 'add', '--all');
  if (!(await runGit(folder, 'status', '--porcelain'))) return;
  await runGit(folder, 'commit', '--quiet', '--no-gpg-sign', '--message', message);
}

const findRef = (folder: string, ref: string) =>
  runGit(folder, 'for-each-ref', '--format=%(refname)', ref);

/** Work from another computer, the work of the task before it, or what the project is now. */
async function findStart(folder: string, taskId: string, before?: string): Promise<string> {
  const remote = await findRef(folder, `refs/remotes/origin/${branchOf(taskId)}`);
  if (remote) return remote;
  const earlier = before && (await findRef(folder, `refs/heads/${branchOf(before)}`));
  if (!earlier) return 'HEAD';
  const isIn = runGit(folder, 'merge-base', '--is-ancestor', earlier, 'HEAD');
  return isIn.then(
    () => 'HEAD',
    () => earlier,
  );
}

/** What Git needs to know to make the copy of a task. */
async function findTarget(
  projectFolder: string,
  { path, taskId, before }: { path: string; taskId: string; before?: string | undefined },
): Promise<string[]> {
  const branch = branchOf(taskId);
  if (await runGit(projectFolder, 'branch', '--list', branch)) return [path, branch];
  const start = await findStart(projectFolder, taskId, before);
  return ['--no-track', '-b', branch, path, start];
}

/** Each task works in a Git worktree in `root`, so agents never touch each other's files. */
export function createWorkspaces(root: string): Workspaces {
  const share = shareRunning<unknown>();
  return {
    prepare: async (projectFolder, taskId, before) => {
      await checkRepository(projectFolder);
      // Where the project is inside its repository.
      const prefix = await runGit(projectFolder, 'rev-parse', '--show-prefix');
      const path = join(root, taskId);
      if (!hasCopy(path)) {
        const find = () => findTarget(projectFolder, { path, taskId, before });
        await share(path, () => makeCopy(projectFolder, path, find));
      }
      return join(path, prefix);
    },
    follow: async (projectFolder, { needed, finished }) => {
      await checkRepository(projectFolder);
      const names = ['--format=%(refname:lstrip=2)', `refs/heads/${branchOf('')}`];
      const known = (await runGit(projectFolder, 'for-each-ref', ...names)).split(/\r?\n/);
      const isHere = (taskId: string) => hasCopy(join(root, taskId));
      const isKnown = (taskId: string) => known.includes(branchOf(taskId));
      if (needed.some((id) => isHere(id) && !isKnown(id))) throw new Refusal('work_elsewhere');
      const copies = [...needed, ...finished].filter((id) => isHere(id) && isKnown(id));
      if (copies.length === 0) return;
      await runGit(projectFolder, 'worktree', 'repair', ...copies.map((id) => join(root, id)));
    },
    save: saveFolder,
  };
}
