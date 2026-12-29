import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { safeStorage } from 'electron';
import { Refusal } from '../refusal';

/** One file that only this user account of the operating system can decrypt. */
export interface KeyFile {
  /** Undefined when there is no file yet. */
  read: () => Promise<string | undefined>;
  write: (content: string) => Promise<void>;
  remove: () => Promise<void>;
}

export function createKeyFile(path: string): KeyFile {
  return {
    read: async () => {
      const encrypted = await readFile(path).catch((error: unknown) => {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
        throw error;
      });
      return encrypted && (await safeStorage.decryptStringAsync(encrypted)).result;
    },
    write: async (content) => {
      if (!(await safeStorage.isAsyncEncryptionAvailable())) throw new Refusal('no_encryption');
      // A crash halfway leaves the old file as it was.
      const next = `${path}.new`;
      await writeFile(next, await safeStorage.encryptStringAsync(content), { mode: 0o600 });
      await rename(next, path);
    },
    remove: () => rm(path, { force: true }),
  };
}
