import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { runGit } from '../../src/main/platform/git';
import {
  closeNotes,
  addProject,
  addTask,
  createDataFolder,
  createRepository,
  launchApp,
  openCard,
  PRETEND_AGENT_APP,
  removeDataFolder,
} from './launch-app';

const KEY = 'pretend-token';

/** Everything the app saved, as one text. */
async function readAll(folder: string): Promise<string> {
  const files = (await readdir(folder)).filter((name) => /^(dalang-kelir|keys)/.test(name));
  const texts = await Promise.all(files.map((name) => readFile(join(folder, name), 'latin1')));
  return texts.join('\n');
}

test('opens a pull request with an account that the project may use', async () => {
  const base = await createDataFolder();
  const data = join(base, 'data');
  try {
    const running = await launchApp(data, PRETEND_AGENT_APP);
    const { page } = running;
    const folder = await createRepository(base);
    await runGit(folder, 'remote', 'add', 'origin', 'https://github.com/me/store.git');
    await addProject(running, folder);
    await page.getByRole('button', { name: 'Vault' }).click();
    await page.getByLabel('Password', { exact: true }).fill('a pretend password');
    await page.getByLabel('Password again').fill('a pretend password');
    await page.getByRole('button', { name: 'Create the Vault' }).click();

    await page.getByRole('button', { name: 'Connect an account' }).click();
    await page.getByLabel('Token').fill(KEY);
    await page.getByRole('button', { name: 'Connect', exact: true }).click();
    await closeNotes(page);
    await page.getByRole('button', { name: 'Allow GitHub in this project' }).click();
    await expect(page.getByText('Only the repository me/store')).toBeVisible();

    await page.getByRole('button', { name: 'Online store' }).click();
    await page.getByRole('button', { name: 'Get issues' }).first().click();
    await expect(page.getByText('1 new issue on the Board.')).toBeVisible();
    await openCard(page, 'Broken link');
    await expect(page.getByText('GitHub #7 in me/store')).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await addTask(page, 'Pull request', 'Todo');
    await openCard(page, 'Pull request');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByText('Let Bima open this pull request?').first()).toBeVisible();
    await page.getByRole('button', { name: 'Approve pull request' }).first().click();
    await expect(page.getByText('1 done, 1 to go, nothing waiting for you')).toBeVisible();
    await running.close();
    const saved = await readAll(data);
    expect(saved).toContain('Pull request opened: https://github.com/me/store/pull/2');
    expect(saved).not.toContain(KEY);
  } finally {
    await removeDataFolder(base);
  }
});
