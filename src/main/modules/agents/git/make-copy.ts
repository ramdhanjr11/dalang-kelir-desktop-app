import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { runGit } from '../../../platform/git';

/** Is there from before Git starts until every file is there, also after a crash. */
const markOf = (path: string) => `${path}.unfinished`;

/** An unfinished copy does not count. Its missing files would look like deleted ones. */
export const hasCopy = (path: string): boolean => existsSync(path) && !existsSync(markOf(path));

/** No agent ever works in an unfinished copy, so there is nothing in it to keep. */
async function discard(projectFolder: string, path: string): Promise<void> {
  await rm(path, { recursive: true, force: true, maxRetries: 3 });
  // Git locks a copy while it makes it, and leaves out locked ones when it cleans up.
  await runGit(projectFolder, 'worktree', 'unlock', path).catch(() => undefined);
  await runGit(projectFolder, 'worktree', 'prune');
  await rm(markOf(path), { force: true });
}

/** Lets Git make a copy of the project. After a failure nothing of it is left. */
export async function makeCopy(
  projectFolder: string,
  path: string,
  findTarget: () => Promise<string[]>,
): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  if (existsSync(markOf(path))) await discard(projectFolder, path);
  await runGit(projectFolder, 'worktree', 'prune');
  const target = await findTarget();
  await writeFile(markOf(path), '');
  try {
    await runGit(projectFolder, 'worktree', 'add', ...target);
  } catch (error) {
    // Whatever stays now is discarded before the next try.
    await discard(projectFolder, path).catch(() => undefined);
    throw error;
  }
  await rm(markOf(path));
}
