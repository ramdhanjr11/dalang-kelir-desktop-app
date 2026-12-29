import { expect, test } from '@playwright/test';
import {
  addProject,
  addTask,
  createDataFolder,
  createRepository,
  launchApp,
  PRETEND_AGENT_APP,
  removeDataFolder,
} from './launch-app';

test('writes a complete report that the user can change', async () => {
  const dataFolder = await createDataFolder();
  const running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  const { page } = running;
  await addProject(running, await createRepository(dataFolder));
  await addTask(page, 'Cart crash', 'Todo');
  await page.getByRole('button', { name: 'Report', exact: true }).click();
  await page.getByRole('button', { name: 'Write with Dalang' }).click();
  const field = page.getByLabel('Report of Online store');
  await expect(field).toHaveValue('Next\n* Cart crash: Planned for tomorrow.');
  await field.fill('Next\n* Cart crash: First thing tomorrow.');
  await page.getByRole('button', { name: 'Next day' }).focus();
  await page.getByRole('button', { name: 'Inbox' }).click();
  await page.getByRole('button', { name: 'Report', exact: true }).click();
  await expect(field).toHaveValue(/First thing tomorrow/);
  const shots = process.env['SHOTS'];
  if (shots) await page.screenshot({ path: `${shots}/r-text.png` });
  await running.close();
  await removeDataFolder(dataFolder);
});
