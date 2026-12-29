import { existsSync } from 'node:fs';
import { secretNames } from '../../shared/secret-files';
import { Refusal } from '../refusal';
import { runGit } from './git';

export interface Repositories {
  /** Whether agents could work here. Refuses if Git itself is missing. */
  exists: (folder: string) => Promise<boolean>;
  /** Makes a repository whose first commit has every file, apart from secrets and packages. */
  create: (folder: string) => Promise<void>;
}

const doesWork = (command: Promise<string>): Promise<boolean> =>
  command.then(
    () => true,
    () => false,
  );

async function checkGit(folder: string): Promise<void> {
  if (!existsSync(folder)) throw new Refusal('folder_missing');
  if (!(await doesWork(runGit(folder, '--version')))) throw new Refusal('no_git');
}

/** Git needs a name for every commit, so it is better to know before the work than after it. */
async function hasIdentity(folder: string): Promise<boolean> {
  const names = ['GIT_AUTHOR_IDENT', 'GIT_COMMITTER_IDENT'];
  const found = await Promise.all(names.map((name) => doesWork(runGit(folder, 'var', name))));
  return found.every(Boolean);
}

const hasCommit = (folder: string) => doesWork(runGit(folder, 'rev-parse', '--verify', 'HEAD'));

/** Refuses with the exact reason why an agent could not finish its work here. */
export async function checkRepository(folder: string): Promise<void> {
  const [isReady, isNamed] = await Promise.all([hasCommit(folder), hasIdentity(folder)]);
  if (isReady && isNamed) return;
  await checkGit(folder);
  throw new Refusal(isReady ? 'no_git_name' : 'no_repository');
}

// A folder needs a second rule for what is in it.
const leftOut = [...secretNames, 'node_modules']
  .flatMap((name) => [name, `${name}/**`])
  .map((name) => `:(exclude,glob,icase)**/${name}`);

export const repositories: Repositories = {
  exists: async (folder) => {
    await checkGit(folder);
    return hasCommit(folder);
  },
  create: async (folder) => {
    await checkGit(folder);
    if (!(await hasIdentity(folder))) throw new Refusal('no_git_name');
    if (!(await doesWork(runGit(folder, 'rev-parse', '--git-dir')))) {
      await runGit(folder, 'init', '--quiet');
    }
    await runGit(folder, 'add', '--all', '--', '.', ...leftOut);
    const message = ['--message', 'First version'];
    await runGit(folder, 'commit', '--quiet', '--allow-empty', '--no-gpg-sign', ...message);
  },
};
