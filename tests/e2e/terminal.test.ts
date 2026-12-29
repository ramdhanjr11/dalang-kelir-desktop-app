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

test('goes on in Claude Code inside the chat and comes back', async () => {
  await page.getByRole('button', { name: 'Open in Claude Code' }).click();
  const screen = page.locator('.xterm-rows');
  await expect(screen).toContainText('Claude Code is ready');
  await expect(page.getByLabel('Message to Dalang')).toBeHidden();
  await page.keyboard.type('Hello Dalang');
  await expect(screen).toContainText('> Hello Dalang');

  // Colours need styles that the page would refuse, and another screen must not lose anything.
  const isGreen = () =>
    screen.evaluate((rows) => {
      const word = [...rows.querySelectorAll('span')].find((span) =>
        span.textContent.includes('Claude Code'),
      );
      return word && getComputedStyle(word).color;
    });
  expect(await isGreen()).toBe('rgb(111, 221, 184)');
  await page.getByRole('button', { name: 'Usage', exact: true }).click();
  await expect(screen).toBeHidden();
  await page.keyboard.press('Control+1');
  await expect(screen).toContainText('> Hello Dalang');

  await page.keyboard.press('Enter');
  await expect(screen).toContainText('Answered');
  await page.keyboard.press('Control+K');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Back to the chat' }).click();
  const log = page.getByRole('log');
  await expect(log.getByText('You typed: Hello Dalang')).toBeVisible();
  await expect(page.getByLabel('Message to Dalang')).toBeVisible();
});
