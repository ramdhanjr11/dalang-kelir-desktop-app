import { expect, test, type Page } from '@playwright/test';
import {
  addProject,
  addTask,
  createDataFolder,
  createRepository,
  launchApp,
  openCard,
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

/** Whether Electron holds a request to stay awake now. It counts them from zero. */
const isAwake = () =>
  running.app.evaluate(({ powerSaveBlocker }) =>
    [0, 1, 2, 3, 4, 5].some((id) => powerSaveBlocker.isStarted(id)),
  );

test('keeps the computer awake only while an agent works', async () => {
  const status = page.getByText('The screen stays on for');
  expect(await isAwake()).toBe(false);
  await addTask(page, 'Slow work', 'Todo');
  await openCard(page, 'Slow work');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(status).toContainText('Online store');
  expect(await isAwake()).toBe(true);
  const shots = process.env['SHOTS'];
  if (shots) await page.screenshot({ path: `${shots}/awake-status.png` });

  await page.getByRole('button', { name: 'Rules' }).click();
  const choice = page.getByRole('radiogroup', { name: 'While agents work' });
  await choice.getByText('As usual').click();
  await expect(status).toHaveCount(0);
  expect(await isAwake()).toBe(false);
  await choice.getByText('Stay awake').click();
  await expect(status).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/awake-rules.png`, fullPage: true });

  await page.getByRole('button', { name: 'Stop all agents' }).click();
  await expect(status).toHaveCount(0);
  expect(await isAwake()).toBe(false);
});
