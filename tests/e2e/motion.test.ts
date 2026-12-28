import { expect, test, type Page } from '@playwright/test';
import { launchApp, type RunningApp } from './launch-app';

let running: RunningApp;
let page: Page;

test.beforeEach(async () => {
  running = await launchApp();
  page = running.page;
});

test.afterEach(async () => {
  await running.close();
});

/** Clicks and counts the movements in the very next frame. */
function countMovementsAfterClick(buttonName: string): Promise<number> {
  return page.evaluate(async (name) => {
    const button = [...document.querySelectorAll<HTMLElement>('button, label')].find(
      (element) => element.textContent === name,
    );
    button?.click();
    await new Promise(requestAnimationFrame);
    return document.getAnimations().filter((animation) => animation.playState === 'running').length;
  }, buttonName);
}

test('moves softly, without delaying the result', async () => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => document.getAnimations().length === 0);

  expect(await countMovementsAfterClick('GitLab')).toBeGreaterThan(0);
  expect(await countMovementsAfterClick('Approve push')).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('H1');

  await page.waitForFunction(() => document.getAnimations().length === 0);
  await expect(page.locator('body > [inert]')).toHaveCount(0);
  await expect(page.locator('[data-gliding]')).toHaveCount(0);
});

test('does not move when the system asks for reduced motion', async () => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();

  expect(await countMovementsAfterClick('GitLab')).toBe(0);
  expect(await countMovementsAfterClick('Approve push')).toBe(0);
  await expect(page.getByText('Checkout page approved and done.')).toBeVisible();
});
