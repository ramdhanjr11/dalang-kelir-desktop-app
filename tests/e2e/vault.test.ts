import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import {
  addProject,
  createDataFolder,
  createRepository,
  launchApp,
  removeDataFolder,
} from './launch-app';

const PASSWORD = 'a pretend password';

test('locks the Vault with a password that is asked again after a restart', async () => {
  const base = await createDataFolder();
  const data = join(base, 'data');
  try {
    const first = await launchApp(data);
    await addProject(first, await createRepository(base));
    await first.page.getByRole('button', { name: 'Vault' }).click();
    await first.page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await first.page.getByLabel('Password again').fill(PASSWORD);
    await first.page.getByRole('button', { name: 'Create the Vault' }).click();
    await expect(first.page.getByRole('heading', { name: 'The Vault is unlocked' })).toBeVisible();
    await first.close();
    // Not even the names of its parts can be read without the operating system.
    const file = await readFile(join(data, 'keys'), 'latin1');
    expect(file).not.toContain('salt');

    const { page, close } = await launchApp(data);
    await page.getByRole('button', { name: 'Vault' }).click();
    await page.getByLabel('Password').fill('another password');
    await page.getByRole('button', { name: 'Unlock' }).click();
    await expect(page.getByText('The password is wrong')).toBeVisible();
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Unlock' }).click();
    await expect(page.getByRole('heading', { name: 'The Vault is unlocked' })).toBeVisible();
    await page.getByRole('button', { name: 'Lock now' }).click();
    await expect(page.getByRole('heading', { name: 'The Vault is locked' })).toBeVisible();
    await close();
  } finally {
    await removeDataFolder(base);
  }
});
