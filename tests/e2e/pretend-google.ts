import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CloudFiles, Google } from '../../src/main/modules/sync';
import { Refusal } from '../../src/main/refusal';

const START = '--pretend-drive=';

/** A folder on this computer, so two copies of the app can share it. */
function createFolderFiles(folder: string): CloudFiles {
  return {
    list: async () => {
      await mkdir(folder, { recursive: true });
      return (await readdir(folder)).map((name) => ({ id: name, name }));
    },
    read: (id) => readFile(join(folder, id), 'utf8'),
    write: async (name, text) => {
      await mkdir(folder, { recursive: true });
      await writeFile(join(folder, name), text);
    },
    remove: (id) => rm(join(folder, id)),
  };
}

/** Accepts one secret and never opens a browser or uses the internet. */
export function createPretendGoogle(): { google: Google; openDrive: () => CloudFiles } {
  const chosen = process.argv.find((option) => option.startsWith(START));
  const folder = chosen?.slice(START.length) ?? join(tmpdir(), 'dalang-kelir-no-drive');
  return {
    google: {
      signIn: (secret) =>
        secret === 'pretend-secret'
          ? Promise.resolve('pretend-refresh-token')
          : Promise.reject(new Refusal('secret_refused')),
      getToken: () => Promise.resolve('pretend-token'),
    },
    openDrive: () => createFolderFiles(folder),
  };
}
