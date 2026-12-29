import { expect, test, type Page } from '@playwright/test';
import {
  addProject,
  addTask,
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

test('keeps the page still while a long chat scrolls', async () => {
  const field = page.getByLabel('Message to Dalang');
  for (const text of ['A line\n'.repeat(200), 'The last one']) {
    await field.fill(text);
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('log').getByText('The last one')).toBeVisible();
  const heights = await page.evaluate(() => {
    window.scrollTo(0, 10_000);
    return { page: document.documentElement.scrollHeight, window: innerHeight, top: scrollY };
  });
  expect(heights).toEqual({ page: heights.window, window: heights.window, top: 0 });
  await expect(field).toBeInViewport();
});

test('breaks a long title inside its card', async () => {
  const title = `src/${'verylongname'.repeat(12)}.ts`;
  await addTask(page, title, 'Todo');
  const heading = page.getByRole('heading', { name: title }).first();
  const isInside = () =>
    heading.evaluate((element) => {
      const button = element.firstElementChild ?? element;
      const card = element.parentElement?.getBoundingClientRect();
      return button.getBoundingClientRect().right <= (card?.right ?? 0);
    });
  await expect(heading).toBeVisible();
  expect(await isInside()).toBe(true);
});
