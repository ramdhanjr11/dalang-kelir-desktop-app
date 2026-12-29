import { statSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { dialog, type BrowserWindow } from 'electron';

export function isFolder(path: string): boolean {
  return isAbsolute(path) && (statSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false);
}

export async function chooseFolder(window: BrowserWindow): Promise<string | null> {
  const { filePaths } = await dialog.showOpenDialog(window, {
    properties: ['openDirectory', 'createDirectory'],
  });
  return filePaths[0] ?? null;
}

export async function chooseFile(window: BrowserWindow): Promise<string | null> {
  // Where people keep SSH keys is hidden on some systems.
  const properties = ['openFile' as const, 'showHiddenFiles' as const];
  const { filePaths } = await dialog.showOpenDialog(window, { properties });
  return filePaths[0] ?? null;
}
