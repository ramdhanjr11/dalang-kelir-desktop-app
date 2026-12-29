import { expect, test, type Page } from '@playwright/test';
import {
  addProject,
  createDataFolder,
  createRepository,
  launchApp,
  PRETEND_AGENT_APP,
  removeDataFolder,
  type RunningApp,
} from './launch-app';

let running: RunningApp;
let page: Page;
let dataFolder: string;

test.beforeEach(async () => {
  dataFolder = await createDataFolder();
  running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  page = running.page;
  await addProject(running, await createRepository(dataFolder));
});

test.afterEach(async () => {
  await running.close();
  await removeDataFolder(dataFolder);
});

test('goes on in Claude Code and comes back', async () => {
  await page.getByRole('button', { name: 'Open in Claude Code' }).click();
  const log = page.getByRole('log');
  await expect(log.getByText('Hello to the terminal')).toBeVisible();
  await expect(page.getByLabel('Message to Dalang')).toBeHidden();
  await page.getByRole('button', { name: 'Take it back' }).click();
  await page.getByLabel('Message to Dalang').fill('Slow work');
  await page.keyboard.press('Enter');
  await expect(log.getByText('I made the cards.')).toBeVisible();
  await expect(log.getByText('Hello from the terminal')).toBeVisible();
});
