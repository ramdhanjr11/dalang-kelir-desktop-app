import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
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

type LaunchedApp = Awaited<ReturnType<typeof launchApp>>;

/** Connects both computers through the pretend Google Drive. */
async function connect(first: LaunchedApp, second: LaunchedApp) {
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
  return remove;
}

/** Both folders get the same remote, as if each computer had cloned it. */
async function cloneForMove(base: string, folder: string): Promise<string> {
  const git = promisify(execFile);
  const remote = join(base, 'remote.git');
  const other = join(base, 'other');
  await git('git', ['clone', '--quiet', '--bare', folder, remote]);
  await git('git', ['remote', 'add', 'origin', remote], { cwd: folder });
  await git('git', ['clone', '--quiet', remote, other]);
  return other;
}

const answerFolder = (app: LaunchedApp['app'], folder: string) =>
  app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, folder);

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
    const remove = await connect(first, second);
    await second.page.getByRole('button', { name: 'Online store', exact: true }).click();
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

test('moves a project to a second computer with its unfinished work', async () => {
  // It opens the app twice and pushes for real.
  test.setTimeout(40_000);
  const base = await createDataFolder();
  const drive = `--pretend-drive=${join(base, 'drive')}`;
  const launch = (name: string) => launchApp(join(base, name), PRETEND_AGENT_APP, drive);
  try {
    const folder = await createRepository(base);
    const other = await cloneForMove(base, folder);
    const [first, second] = [await launch('first'), await launch('second')];
    await addProject(first, folder);
    await addTask(first.page, 'Slow work', 'Todo');
    await Promise.all([openComputers(first.page), openComputers(second.page)]);
    await connect(first, second);

    await first.page.getByRole('button', { name: 'Prepare to move Online store' }).click();
    const release = first.page.getByRole('dialog');
    await expect(release.getByText(/work of|already pushed/)).toBeVisible();
    await release.getByRole('button', { name: 'Prepare to move', exact: true }).click();
    await expect(first.page.getByText(/^Online store is ready/)).toBeVisible();

    await second.page.getByRole('button', { name: 'Vault' }).click();
    await second.page.getByRole('button', { name: 'Computers' }).click();
    await second.page.getByRole('button', { name: 'Continue Online store here' }).click();
    const take = second.page.getByRole('dialog');
    await expect(take.getByText(/^Everything is ready/)).toBeVisible();
    await answerFolder(second.app, other);
    await take.getByRole('button', { name: 'Choose folder' }).click();
    await take.getByRole('button', { name: 'Continue here' }).click();
    await expect(second.page.getByText('Online store now runs on this computer.')).toBeVisible();
    await expect(
      second.page.getByRole('button', { name: 'Prepare to move Online store' }),
    ).toBeVisible();
    await Promise.all([first.close(), second.close()]);
  } finally {
    await removeDataFolder(base);
  }
});
