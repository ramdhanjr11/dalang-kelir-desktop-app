import { existsSync } from 'node:fs';
import { rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isSecretName } from '../../../../shared/secret-files';
import { runGit } from '../../../platform/git';

/** Files Git does not save, such as packages. Someone may have written the secret ones by hand. */
async function hasOwnSecrets(copy: string): Promise<boolean> {
  const options = ['--others', '--ignored', '--exclude-standard', '--directory', '-z'];
  const ignored = await runGit(copy, 'ls-files', ...options);
  return ignored.split('\0').some((path) => path.split('/').some(isSecretName));
}

/** Removes the copy of a task. Returns false, with everything still there, if it must stay. */
export async function removeCopy(projectFolder: string, copy: string): Promise<boolean> {
  if (!existsSync(copy)) return true;
  if ((await runGit(copy, 'status', '--porcelain')) || (await hasOwnSecrets(copy))) return false;
  const away = join(dirname(copy), `removed-${Date.now().toString()}`);
  try {
    // Windows refuses this while a program uses the folder, so it is never half removed.
    await rename(copy, away);
  } catch {
    return false;
  }
  // Not with Git, which could follow links out of the folder.
  await rm(away, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined);
  await runGit(projectFolder, 'worktree', 'prune').catch(() => undefined);
  return true;
}
