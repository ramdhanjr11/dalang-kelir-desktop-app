import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  addProject,
  catchCopy,
  createDataFolder,
  createRepository,
  launchApp,
  PRETEND_AGENT_APP,
  removeDataFolder,
} from './launch-app';

async function openComputers(page: Page) {
  await page.getByRole('button', { name: 'Vault' }).click();
  await page.getByLabel('Password', { exact: true }).fill('a pretend password');
  await page.getByLabel('Password again').fill('a pretend password');
  await page.getByRole('button', { name: 'Create the Vault' }).click();
  await page.getByRole('heading', { name: 'The Vault is unlocked' }).waitFor();
  await page.getByRole('button', { name: 'Computers' }).click();
}

test('connects two computers, removes one and gives the rest a new key', async () => {
  // It opens the app twice.
  test.setTimeout(20_000);
  const base = await createDataFolder();
  const drive = `--pretend-drive=${join(base, 'drive')}`;
  const launch = (name: string) => launchApp(join(base, name), PRETEND_AGENT_APP, drive);
  try {
    const folder = await createRepository(base);
    const [first, second] = [await launch('first'), await launch('second')];
    for (const running of [first, second]) {
      await addProject(running, folder);
      await openComputers(running.page);
    }
    await first.page.getByLabel('Google code').fill('pretend-secret');
    await first.page.getByRole('button', { name: 'Sign in with Google' }).click();
    const copied = catchCopy(first.app);
    await first.page.getByRole('button', { name: 'Copy recovery key' }).click();
    await expect(first.page.getByText('Recovery key copied.')).toBeVisible();

    await second.page.getByText('I have a recovery key').click();
    await second.page.getByLabel('Recovery key', { exact: true }).fill(await copied);
    await second.page.getByRole('button', { name: 'Sign in with Google' }).click();
    const remove = second.page.getByRole('button', { name: /^Remove/ });
    await expect(remove).toHaveCount(1);
    await remove.click();
    await second.page.getByRole('button', { name: 'Remove', exact: true }).last().click();
    await expect(remove).toHaveCount(0);

    await first.page.getByRole('button', { name: 'Vault' }).click();
    await first.page.getByRole('button', { name: 'Computers' }).click();
    await expect(
      first.page.getByRole('heading', { name: 'There is a new recovery key' }),
    ).toBeVisible();
    await Promise.all([first.close(), second.close()]);
  } finally {
    await removeDataFolder(base);
  }
});
