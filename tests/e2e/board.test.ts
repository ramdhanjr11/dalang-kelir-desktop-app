import { expect, test, type Page } from '@playwright/test';
import {
  addProject,
  addTask,
  createDataFolder,
  launchApp,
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
  await addProject(running, dataFolder);
  await addTask(page, 'Cart crash', 'Issues');
  await addTask(page, 'Blurry images', 'Issues');
});

test.afterEach(async () => {
  await running.close();
  await removeDataFolder(dataFolder);
});

const cardsIn = (column: string) =>
  page.getByRole('region', { name: column }).getByRole('heading', { level: 3 });

/** Approves the issue and says whether its card was moving in one of the next frames. */
async function approveAndWatch(title: string): Promise<boolean> {
  await page.getByRole('button', { name: title }).click();
  return page.evaluate(async () => {
    const buttons = [...document.querySelectorAll('button')];
    buttons.find((button) => button.textContent === 'Move to Todo')?.click();
    for (let frame = 0; frame < 30; frame += 1) {
      if (document.querySelector('[data-gliding]')) return true;
      await new Promise(requestAnimationFrame);
    }
    return false;
  });
}

test('keeps the Board after a restart', async () => {
  await page.getByRole('button', { name: 'Blurry images' }).click();
  await page.getByLabel('Priority').selectOption('High priority');
  await page.getByRole('button', { name: 'Move up' }).click();
  await expect(cardsIn('Issues')).toHaveText(['Blurry images', 'Cart crash']);
  await page.keyboard.press('Escape');
  await approveAndWatch('Cart crash');
  await expect(cardsIn('Todo')).toHaveText(['Cart crash']);

  await running.close();
  running = await launchApp(dataFolder);
  page = running.page;
  await expect(cardsIn('Todo')).toHaveText(['Cart crash']);
  await expect(cardsIn('Issues')).toHaveText(['Blurry images']);
  await expect(page.getByText('High priority')).toBeVisible();
});

test('glides a card to its new column', async () => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await approveAndWatch('Cart crash')).toBe(true);
  await expect(page.locator('[data-gliding]')).toHaveCount(0);
  await expect(page.locator('body > [inert]')).toHaveCount(0);
});

test('does not move anything when the system asks for reduced motion', async () => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await approveAndWatch('Cart crash')).toBe(false);
  await expect(cardsIn('Todo')).toHaveText(['Cart crash']);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('copies the report of the day with own work', async () => {
  await approveAndWatch('Cart crash');
  await page.getByRole('button', { name: 'Report', exact: true }).click();
  await page.getByLabel('Something you did yourself').fill('Called the shop');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: 'Leave out Cart crash' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(1);

  // The real clipboard belongs to the person at this computer.
  await running.app.evaluate(({ app, clipboard }) => {
    clipboard.writeText = (text) => {
      app.emit('pretend-copy', text);
      return Promise.resolve();
    };
  });
  const copied = running.app.evaluate(
    ({ app }) =>
      new Promise<string>((resolve) => {
        app.once('pretend-copy' as 'ready', resolve as () => void);
      }),
  );
  await page.getByRole('button', { name: 'Copy report' }).click();
  await expect(page.getByText(/^The report is copied/)).toBeVisible();
  expect(await copied).toMatch(/^Daily report, [\s\S]*Other work\n- Done: Called the shop$/);
});
