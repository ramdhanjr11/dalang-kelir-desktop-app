import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { _electron, expect, test, type ElectronApplication, type Page } from '@playwright/test';

let app: ElectronApplication;
let page: Page;
let dataFolder: string;

test.beforeAll(async () => {
  dataFolder = await mkdtemp(join(tmpdir(), 'dalang-kelir-'));
  app = await _electron.launch({ args: ['.', `--user-data-dir=${dataFolder}`] });
  page = await app.firstWindow();
});

test.afterAll(async () => {
  await app.close();
  await rm(dataFolder, { recursive: true, force: true });
});

test('opens a visible window', async () => {
  await expect(page.getByRole('heading', { name: 'Online store' })).toBeVisible();
  // The window appears just after the page is ready, so this waits for it.
  await expect
    .poll(() =>
      app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().map((window) => window.isVisible()),
      ),
    )
    .toEqual([true]);
});

test('gives the page no access to Node or Electron', async () => {
  const found = await page.evaluate(() =>
    ['require', 'process', 'module', 'Buffer', 'electron'].filter((name) => name in globalThis),
  );
  expect(found).toEqual([]);
});

test('refuses new windows', async () => {
  const wasRefused = await page.evaluate(() => window.open('about:blank') === null);

  expect(wasRefused).toBe(true);
  expect(app.windows()).toHaveLength(1);
});

test('blocks inline scripts and outside connections', async () => {
  await page.evaluate(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      document.body.dataset['blocked'] =
        `${document.body.dataset['blocked'] ?? ''} ${event.effectiveDirective}`;
    });
    const script = document.createElement('script');
    script.textContent = 'document.title = "changed"';
    document.head.append(script);
    fetch('https://example.com/').catch(() => undefined);
  });

  await expect(page.locator('body')).toHaveAttribute('data-blocked', / script-src-elem/);
  await expect(page.locator('body')).toHaveAttribute('data-blocked', / connect-src/);
  expect(await page.title()).toBe('Dalang Kelir');
});

// Runs last: Playwright keeps waiting for the refused navigation, so the page cannot be used after it.
test('refuses to leave the app', async () => {
  const wasRefused = app.evaluate(
    ({ webContents }) =>
      new Promise<boolean | undefined>((resolve) => {
        webContents.getAllWebContents()[0]?.once('will-navigate', (event) => {
          resolve(event.defaultPrevented);
        });
      }),
  );
  await page.evaluate(() => {
    window.location.href = 'https://example.com/';
  });

  expect(await wasRefused).toBe(true);
});
