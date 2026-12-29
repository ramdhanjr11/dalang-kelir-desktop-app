import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { runGit } from '../../src/main/platform/git';
import {
  addProject,
  createDataFolder,
  createRepository,
  launchApp,
  openCard,
  PRETEND_AGENT_APP,
  removeDataFolder,
} from './launch-app';

test('connects an own GitLab and another service', async () => {
  const base = await createDataFolder();
  try {
    const running = await launchApp(join(base, 'data'), PRETEND_AGENT_APP);
    const { page } = running;
    const press = (name: string) => page.getByRole('button', { name, exact: true }).first().click();
    const folder = await createRepository(base);
    await runGit(folder, 'remote', 'add', 'origin', 'git@git.example.com:team/web/store.git');
    await addProject(running, folder);
    await press('Vault');
    await page.getByLabel('Password', { exact: true }).fill('a pretend password');
    await page.getByLabel('Password again').fill('a pretend password');
    await press('Create the Vault');

    // A dialog that closes leaves a fading picture of itself, which has no role.
    const dialog = page.getByRole('dialog');
    await press('Connect an account');
    await dialog.getByText('GitLab', { exact: true }).click();
    await dialog.getByLabel('Address').fill('https://git.example.com/');
    await dialog.locator('[type=password]').fill('pretend-token');
    await press('Connect');
    await press('Allow GitLab in this project');
    await expect(page.getByText('Only the repository team/web/store')).toBeVisible();

    await press('Connect an account');
    await dialog.getByText('Other', { exact: true }).click();
    await dialog.getByLabel('Name in Dalang Kelir').fill('Unity');
    await dialog.getByLabel('Address').fill('https://services.example.com');
    await dialog.getByText('ID and secret', { exact: true }).click();
    await dialog.locator('[type=password]').fill('id:pretend');
    await press('Connect');
    await press('Allow Unity in this project');
    await expect(page.getByText('Only requests to https://services.example.com')).toBeVisible();
    await expect(page.getByRole('radiogroup', { name: 'Send changes, Unity' })).toBeVisible();

    await press('Online store');
    await press('Get issues');
    await openCard(page, 'Broken link');
    await expect(page.getByText('GitLab #7 in team/web/store')).toBeVisible();
    await running.close();
  } finally {
    await removeDataFolder(base);
  }
});
