import { readFile, stat, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { dialog, type BrowserWindow } from 'electron';
import { Refusal } from '../refusal';

const filters = [{ name: 'Dalang Kelir', extensions: ['dalang'] }];
const LARGEST = 20 * 1024 * 1024;

export interface BackupFiles {
  /** Asks where to save. Gives the name of the file, or null when the user changes their mind. */
  save: (suggestedName: string, content: string) => Promise<string | null>;
  open: () => Promise<{ name: string; content: string } | null>;
}

export function createBackupFiles(window: BrowserWindow): BackupFiles {
  return {
    save: async (defaultPath, content) => {
      const { filePath, canceled } = await dialog.showSaveDialog(window, { defaultPath, filters });
      if (canceled || !filePath) return null;
      await writeFile(filePath, content, 'utf8');
      return basename(filePath);
    },
    open: async () => {
      const { filePaths } = await dialog.showOpenDialog(window, {
        properties: ['openFile'],
        filters,
      });
      const [path] = filePaths;
      if (!path) return null;
      if ((await stat(path)).size > LARGEST) throw new Refusal('not_a_backup');
      return { name: basename(path), content: await readFile(path, 'utf8') };
    },
  };
}
