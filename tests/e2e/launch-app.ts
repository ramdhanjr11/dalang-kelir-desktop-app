import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { _electron, type ElectronApplication, type Page } from '@playwright/test';

export interface RunningApp {
  app: ElectronApplication;
  page: Page;
  close: () => Promise<void>;
}

/** Starts the built app with its own empty data folder. */
export async function launchApp(): Promise<RunningApp> {
  const dataFolder = await mkdtemp(join(tmpdir(), 'dalang-kelir-'));
  const app = await _electron.launch({ args: ['.', `--user-data-dir=${dataFolder}`] });
  const page = await app.firstWindow();
  await page.waitForLoadState();
  return {
    app,
    page,
    close: async () => {
      await app.close();
      await rm(dataFolder, { recursive: true, force: true });
    },
  };
}
