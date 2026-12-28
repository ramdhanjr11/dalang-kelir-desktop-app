import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { _electron, type ElectronApplication, type Page } from '@playwright/test';

export interface RunningApp {
  app: ElectronApplication;
  page: Page;
  /** Closes the app but keeps its data, so it can be opened again. */
  close: () => Promise<void>;
}

export const createDataFolder = () => mkdtemp(join(tmpdir(), 'dalang-kelir-'));
export const removeDataFolder = (path: string) => rm(path, { recursive: true, force: true });

/** Starts the built app with its own data folder, away from the data of the real app. */
export async function launchApp(dataFolder: string): Promise<RunningApp> {
  const app = await _electron.launch({ args: ['.', `--user-data-dir=${dataFolder}`] });
  const page = await app.firstWindow();
  await page.waitForLoadState();
  return { app, page, close: () => app.close() };
}

export async function addProject({ app, page }: RunningApp, folder: string): Promise<void> {
  // The folder window belongs to Windows and cannot be used by a test.
  await app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [path] });
  }, folder);
  await page.getByLabel('Project name').fill('Online store');
  await page.getByRole('button', { name: 'Choose folder' }).click();
  await page.getByRole('button', { name: 'Create Dalang' }).click();
  await page.getByRole('heading', { name: 'Online store' }).waitFor();
}

export async function addTask(page: Page, title: string, column: 'Issues' | 'Todo') {
  await page.getByRole('button', { name: 'Add a task' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Title').fill(title);
  await dialog.getByText(column, { exact: true }).click();
  await dialog.getByRole('button', { name: 'Add a task' }).click();
  await page.getByRole('region', { name: column }).getByRole('button', { name: title }).waitFor();
}
