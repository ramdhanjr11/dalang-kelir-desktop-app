import { expect, test, type Page } from '@playwright/test';
import { createDataFolder, launchApp, removeDataFolder, type RunningApp } from './launch-app';

let running: RunningApp;
let page: Page;
let dataFolder: string;

test.beforeEach(async () => {
  dataFolder = await createDataFolder();
  running = await launchApp(dataFolder);
  page = running.page;
});

test.afterEach(async () => {
  await running.close();
  await removeDataFolder(dataFolder);
});

declare global {
  interface Window {
    /** Seconds that the longest movement of the splash took. Set once the splash is gone. */
    splashMoved?: number;
  }
}

/** The splash is gone before a test could look at it, so the page itself keeps watch. */
function watchSplash(): void {
  let longest = 0;
  document.addEventListener('animationend', ({ target, elapsedTime }) => {
    if ((target as Element).closest('#splash')) longest = Math.max(longest, elapsedTime);
  });
  new MutationObserver((changes) => {
    const removed = changes.flatMap(({ removedNodes }) => [...removedNodes]);
    if (removed.some((node) => (node as Element).id === 'splash')) window.splashMoved = longest;
  }).observe(document, { childList: true, subtree: true });
}

const readMoved = () => page.evaluate(() => window.splashMoved);

test('welcomes the user, lets clicks through and goes away', async () => {
  await page.addInitScript(watchSplash);
  await page.reload({ waitUntil: 'commit' });
  await page.getByLabel('Project name').click();
  await expect.poll(readMoved).toBeGreaterThan(0.5);
  await expect(page.getByLabel('Project name')).toBeFocused();
});

test('does not move when the computer asks for less movement', async () => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(watchSplash);
  await page.reload({ waitUntil: 'commit' });
  await expect.poll(readMoved).toBe(0);
});
