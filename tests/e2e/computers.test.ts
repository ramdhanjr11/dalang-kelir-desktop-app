import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  addProject,
  addTask,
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

test('shows a project on a second computer, removes one and gives the rest a new key', async () => {
  // It opens the app twice.
  test.setTimeout(20_000);
  const base = await createDataFolder();
  const drive = `--pretend-drive=${join(base, 'drive')}`;
  const launch = (name: string) => launchApp(join(base, name), PRETEND_AGENT_APP, drive);
  try {
    const folder = await createRepository(base);
    const [first, second] = [await launch('first'), await launch('second')];
    await addProject(first, folder);
    await addTask(first.page, 'Cart crash', 'Todo');
    // The second computer starts without any project.
    await Promise.all([openComputers(first.page), openComputers(second.page)]);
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
    await second.page.getByRole('button', { name: 'Online store' }).click();
    await expect(second.page.getByText(/^The agents of this project run on/)).toBeVisible();
    await expect(
      second.page.getByRole('heading', { level: 3 }).getByRole('button', { name: 'Cart crash' }),
    ).toBeVisible();
    await second.page.getByRole('button', { name: 'Computers' }).click();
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
