import { rm, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { runGit } from '../../../platform/git';
import { invisible } from '../../../platform/invisible';
import { removeSecrets } from '../../../platform/remove-secrets';
import { runCommand } from '../../../platform/run-command';
import type { PreparedAction } from '../../vault';
import { isAllowedPath } from '../file-policy';

/** Something is wrong with the request itself. The agent reads why. */
export class InvalidAction extends Error {}

/** The user sees every command anyway. This tells an agent early that there is another way. */
const connects = /(?:^|[^\w.:-])(?:ssh|scp|sftp|ssh-[a-z]+)(?:\.exe)?(?=$|[\s"';&|)])|\.ssh\b/i;

export function prepareCommand(folder: string, command: string, reason: string): PreparedAction {
  if (invisible.test(command)) {
    throw new InvalidAction('Write one command on one line, without invisible characters.');
  }
  if (connects.test(command)) {
    throw new InvalidAction('Do not use SSH here. Ask with read_server or run_on_server.');
  }
  return {
    kind: 'command',
    target: folder,
    command,
    reason,
    run: async (signal) => {
      const { exitCode, output } = await runCommand(command, folder, signal);
      const result = exitCode === null ? 'Stopped' : `Exit code ${String(exitCode)}`;
      return { isOk: exitCode === 0, result, text: `${result}\n${output}` };
    },
  };
}

export async function prepareDelete(
  folder: string,
  path: string,
  reason: string,
): Promise<PreparedAction> {
  const full = resolve(folder, path);
  if (invisible.test(path) || !isAllowedPath(folder, path)) {
    throw new InvalidAction('This path is outside the folder of your task or holds secrets.');
  }
  const found = await stat(full).catch(() => undefined);
  if (!found?.isFile()) throw new InvalidAction('Only a single file that exists can be deleted.');
  return {
    kind: 'delete',
    target: folder,
    command: full,
    reason,
    run: async () => {
      // The path may lead somewhere else by now.
      if (!isAllowedPath(folder, path)) {
        return { isOk: false, result: 'The path changed', text: 'The path changed. Ask again.' };
      }
      await rm(full);
      return { isOk: true, result: 'Deleted', text: 'Deleted.' };
    },
  };
}

async function findPushAddress(folder: string): Promise<string> {
  try {
    return await runGit(folder, 'remote', 'get-url', '--push', 'origin');
  } catch {
    throw new InvalidAction('This project has no remote named origin, so nothing can be pushed.');
  }
}

/** Fixes the commit and the address, so an approval cannot be used for anything else. */
export async function preparePush(
  folder: string,
  branch: string,
  reason: string,
): Promise<PreparedAction> {
  const address = await findPushAddress(folder);
  const commit = await runGit(folder, 'rev-parse', 'HEAD');
  const refspec = `${commit}:refs/heads/${branch}`;
  return {
    kind: 'push',
    target: removeSecrets(address),
    command: `git push origin ${refspec}`,
    reason,
    run: async () => {
      if ((await findPushAddress(folder)) !== address) {
        return {
          isOk: false,
          result: 'The address changed',
          text: 'The address changed. Ask again.',
        };
      }
      try {
        await runGit(folder, 'push', 'origin', refspec);
        return { isOk: true, result: 'Pushed', text: `Pushed to ${branch}.` };
      } catch (error) {
        const text = removeSecrets(String(error));
        return { isOk: false, result: 'The push failed', text: `The push failed. ${text}` };
      }
    },
  };
}
