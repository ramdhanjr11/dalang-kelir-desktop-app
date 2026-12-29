import { expect, test } from '@playwright/test';
import {
  addProject,
  addTask,
  createDataFolder,
  createRepository,
  launchApp,
  openCard,
  PRETEND_AGENT_APP,
  removeDataFolder,
} from './launch-app';

test('answers a question from the Inbox, after undoing the first answer', async () => {
  const dataFolder = await createDataFolder();
  const running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  const { page } = running;
  try {
    await addProject(running, await createRepository(dataFolder));
    await addTask(page, 'An idea', 'Issues');
    await addTask(page, 'Choice of colour', 'Todo');
    await openCard(page, 'Choice of colour');
    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByRole('button', { name: /^Inbox.*1 waiting/ }).click();

    await expect(page.getByText('Which colour should the button have?')).toBeVisible();
    await page.getByRole('button', { name: /^Green/ }).click();
    await page.getByRole('button', { name: 'Undo' }).click();
    await page.getByRole('button', { name: /^Blue/ }).click();
    // The next answer sends the one before it, so nobody has to wait here.
    await page.getByRole('button', { name: 'Move to Todo' }).click();
    await expect(page.getByText('Answered: Blue')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nothing is waiting for you' })).toBeVisible();
  } finally {
    await running.close();
    await removeDataFolder(dataFolder);
  }
});
