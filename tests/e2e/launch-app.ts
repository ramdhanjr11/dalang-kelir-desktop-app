import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { _electron, type ElectronApplication, type Page } from '@playwright/test';
import { runGit } from '../../src/main/platform/git';

export interface RunningApp {
  app: ElectronApplication;
  page: Page;
  /** Closes the app but keeps its data, so it can be opened again. */
  close: () => Promise<void>;
}

export const createDataFolder = () => mkdtemp(join(tmpdir(), 'dalang-kelir-'));
export const removeDataFolder = async (path: string): Promise<void> => {
  const options = { recursive: true, force: true, maxRetries: 5, retryDelay: 100 };
  await Promise.all([rm(path, options), rm(`${path}-worktrees`, options)]);
};

/** The same app, but its agents are pretend ones that cost nothing. */
export const PRETEND_AGENT_APP = 'out/main/pretend-agent-app.js';

/** A project folder with one commit, as agents need it. */
export async function createRepository(parent: string): Promise<string> {
  const folder = join(parent, 'project');
  await mkdir(folder);
  await writeFile(join(folder, 'readme.txt'), 'Hello');
  await runGit(folder, 'init', '--quiet');
  await runGit(folder, 'config', 'user.name', 'Test');
  await runGit(folder, 'config', 'user.email', 'test@example.com');
  await runGit(folder, 'add', '--all');
  await runGit(folder, 'commit', '--quiet', '--message', 'First');
  return folder;
}

/** Starts the built app with its own data folder, away from the data of the real app. */
export async function launchApp(
  dataFolder: string,
  entry = '.',
  ...options: string[]
): Promise<RunningApp> {
  const args = [entry, `--user-data-dir=${dataFolder}`, ...options];
  const app = await _electron.launch({ args });
  const page = await app.firstWindow();
  await page.waitForLoadState();
  return { app, page, close: () => app.close() };
}

/** Catches the next copied text. The real clipboard belongs to the person at this computer. */
export const catchCopy = (running: ElectronApplication): Promise<string> =>
  running.evaluate(
    ({ clipboard }) =>
      new Promise<string>((resolve) => {
        clipboard.writeText = (text) => {
          resolve(text);
          return Promise.resolve();
        };
      }),
  );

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

/** The card on the board. The name of its task is also next to its agent on the left. */
export const openCard = (page: Page, title: string) =>
  page.getByRole('heading', { level: 3 }).getByRole('button', { name: title }).click();

export async function addTask(page: Page, title: string, column: 'Issues' | 'Todo') {
  await page.getByRole('button', { name: 'Add a task' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Title').fill(title);
  await dialog.getByText(column, { exact: true }).click();
  await dialog.getByRole('button', { name: 'Add a task' }).click();
  await page.getByRole('region', { name: column }).getByRole('button', { name: title }).waitFor();
}

/** A note can cover a button for some seconds. */
export async function closeNotes(page: Page) {
  const button = page.getByRole('button', { name: 'Close this note' });
  await button.first().waitFor();
  for (let left = await button.count(); left > 0; left -= 1) await button.first().click();
}
