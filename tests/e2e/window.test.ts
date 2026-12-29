import { once } from 'node:events';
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

const cardsIn = (column: string) =>
  page.getByRole('region', { name: column }).getByRole('heading', { level: 3 });

async function startTask(title: string) {
  await addTask(page, title, 'Todo');
  await openCard(page, title);
  await page.getByRole('button', { name: 'Start' }).click();
}

test('asks before the window closes while an agent works', async () => {
  const closeWindow = () =>
    running.app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.close();
    });
  const isVisible = () =>
    running.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isVisible());
  await startTask('Slow one');
  await expect(cardsIn('In progress')).toHaveCount(1);
  await closeWindow();
  await page.getByRole('button', { name: 'Keep working' }).click();
  await expect.poll(isVisible).toBe(false);
  await running.app.evaluate(({ app }) => {
    app.emit('second-instance');
  });
  expect(await isVisible()).toBe(true);
  await expect(cardsIn('In progress')).toHaveCount(1);

  await closeWindow();
  const gone = once(running.app.process(), 'exit');
  // The app may be gone before the click has reported back.
  const stop = page.getByRole('button', { name: 'Stop and close' });
  await stop.click().catch(() => undefined);
  await gone;
  running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  page = running.page;
  await expect(cardsIn('Todo')).toHaveText(['Slow one']);
});

test('opens the page again after it crashed, and the agent goes on', async () => {
  await startTask('Slow one');
  await expect(cardsIn('In progress')).toHaveCount(1);
  // The page object of a crashed page is of no use any more, so the window itself is asked.
  const read = () =>
    running.app
      .evaluate(({ BrowserWindow }) => {
        const contents = BrowserWindow.getAllWindows()[0]?.webContents;
        const isGone = !contents || contents.isCrashed() || contents.isLoading();
        if (isGone) return '';
        return contents.executeJavaScript('document.body.innerText') as Promise<string>;
      })
      // The page can also go away while it is being read.
      .catch(() => '');
  await running.app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.webContents.forcefullyCrashRenderer();
  });
  await expect.poll(read).toContain('opened again. Agents kept working.');
  await expect.poll(read).toContain('Stop all agents');
});
