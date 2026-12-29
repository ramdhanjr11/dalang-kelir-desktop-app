import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Addition, AdditionResponses } from '../../../../shared/addition';
import { runGit } from '../../../platform/git';
import { Refusal } from '../../../refusal';
import { removeCopy } from './remove-copy';
import { branchOf, saveFolder } from './workspaces.adapter';

export interface Additions {
  /** Changes no file. */
  check: (projectFolder: string, taskId: string) => Promise<Addition>;
  /** Adds the work as one step to the branch of the project, or changes nothing at all. */
  add: (
    projectFolder: string,
    work: { taskId: string; commit: string; title: string },
  ) => Promise<AdditionResponses['addToProject'] & { target: string }>;
}

/** What the project would be with the work in it. */
interface Merge {
  tree: string;
  conflicts: string[];
}

const tryGit = (folder: string, ...command: string[]) =>
  runGit(folder, ...command).catch(() => undefined);

const hasChanges = async (folder: string) =>
  (await runGit(folder, '--no-optional-locks', 'status', '--porcelain')) !== '';

/** Works in the store of Git only, so the files of the project stay as they are. */
async function merge(folder: string, head: string, commit: string): Promise<Merge> {
  const options = ['--write-tree', '--name-only', '--no-messages', '-z'];
  const read = (output: string): Merge => {
    const [tree = '', ...conflicts] = output.split('\0').filter(Boolean);
    return { tree, conflicts };
  };
  try {
    return read(await runGit(folder, 'merge-tree', ...options, head, commit));
  } catch (error) {
    // Git ends with 1 for a conflict, and with something else when it failed.
    const { code, stdout } = error as { code?: unknown; stdout?: string };
    if (code === 1 && stdout) return read(stdout.trim());
    throw error;
  }
}

/** Compares the work with where the project is now. */
async function compare(projectFolder: string, copy: string, taskId: string) {
  const branch = branchOf(taskId);
  const commit = await tryGit(projectFolder, 'rev-parse', '--verify', `refs/heads/${branch}`);
  if (!commit) return { addition: { status: 'none' } satisfies Addition };
  const head = await runGit(projectFolder, 'rev-parse', 'HEAD');
  const isIn =
    (await tryGit(projectFolder, 'merge-base', '--is-ancestor', commit, head)) !== undefined;
  if (isIn && !(existsSync(copy) && (await hasChanges(copy)))) {
    return { addition: { status: 'added' } satisfies Addition };
  }
  const target = await tryGit(projectFolder, 'symbolic-ref', '--quiet', '--short', 'HEAD');
  if (!target) return { addition: { status: 'no_branch' } satisfies Addition };
  const { tree, conflicts: files } = await merge(projectFolder, head, commit);
  const addition: Addition =
    files.length > 0
      ? { status: 'conflict', branch, target, files }
      : { status: 'ready', commit, target };
  return { addition, head, tree };
}

export function createAdditions(root: string): Additions {
  return {
    check: async (projectFolder, taskId) => {
      const { addition } = await compare(projectFolder, join(root, taskId), taskId);
      // Without a copy there are no changes to look at.
      const isShown = addition.status === 'added' || existsSync(join(root, taskId));
      return isShown ? addition : { status: 'none' };
    },
    add: async (projectFolder, { taskId, commit, title }) => {
      const copy = join(root, taskId);
      if (existsSync(copy) && (await hasChanges(copy))) {
        // Someone went on in the copy. That is saved now, but it has to be looked at first.
        await saveFolder(copy, 'Later changes');
        throw new Refusal('work_changed');
      }
      const { addition, head, tree } = await compare(projectFolder, copy, taskId);
      if (addition.status !== 'ready' || addition.commit !== commit || !head || !tree) {
        throw new Refusal('work_changed');
      }
      const parents = ['-p', head, '-p', commit];
      const step = await runGit(projectFolder, 'commit-tree', tree, ...parents, '-m', title);
      const options = ['--ff-only', '--no-autostash', '--no-overwrite-ignore', '--quiet'];
      // Git checks every file first. It never writes over something that is not saved.
      if ((await tryGit(projectFolder, 'merge', ...options, step)) === undefined) {
        throw new Refusal('project_in_the_way');
      }
      const isRemoved = await removeCopy(projectFolder, copy).catch(() => false);
      return { target: addition.target, isCopyKept: !isRemoved };
    },
  };
}
