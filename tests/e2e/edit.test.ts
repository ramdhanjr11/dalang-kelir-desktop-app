import { expect, test, type Page } from '@playwright/test';
import {
  addProject,
  addTask,
  createDataFolder,
  createRepository,
  launchApp,
  openCard,
  removeDataFolder,
  type RunningApp,
} from './launch-app';

let running: RunningApp;
let page: Page;
let dataFolder: string;

test.beforeEach(async () => {
  dataFolder = await createDataFolder();
  running = await launchApp(dataFolder);
  page = running.page;
  await addProject(running, await createRepository(dataFolder));
});

test.afterEach(async () => {
  await running.close();
  await removeDataFolder(dataFolder);
});

const press = (name: string) =>
  page.getByRole('dialog').getByRole('button', { name, exact: true }).click();
const cards = () => page.getByRole('region', { name: 'Todo' }).getByRole('heading', { level: 3 });

test('edits a task, removes it and brings it back', async () => {
  await addTask(page, 'Cart crash', 'Todo');
  await openCard(page, 'Cart crash');
  await press('Edit');
  await page.getByLabel('Title').fill('Cart is empty');
  await press('Save');
  await expect(cards()).toHaveText(['Cart is empty']);
  await openCard(page, 'Cart is empty');
  await press('Remove');
  await expect(cards()).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(cards()).toHaveText(['Cart is empty']);
});

test('renames a project, archives it and brings it back', async () => {
  await page.getByRole('button', { name: 'Change project' }).click();
  await page.getByLabel('Project name').fill('Shop');
  await press('Save');
  await expect(page.getByRole('heading', { name: 'Shop', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Change project' }).click();
  await press('Archive');
  await page.getByRole('button', { name: 'Bring back Shop' }).click();
  await expect(page.getByRole('heading', { name: 'Shop', level: 1 })).toBeVisible();
});
