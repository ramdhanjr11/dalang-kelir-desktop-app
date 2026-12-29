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

interface WithNotice {
  pretendNotice?: { text: string; onClick: () => void };
}

test('tells about a question while the window is hidden, and a click opens it', async () => {
  const dataFolder = await createDataFolder();
  const running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  const { app, page } = running;
  try {
    await addProject(running, await createRepository(dataFolder));
    await addTask(page, 'Choice of colour', 'Todo');
    await openCard(page, 'Choice of colour');
    await page.getByRole('button', { name: 'Start' }).click();
    await app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.hide();
    });
    const readText = () => app.evaluate(() => (globalThis as WithNotice).pretendNotice?.text);
    await expect.poll(readText).toMatch(/^Bima needs you: Choice of colour/);
    await app.evaluate(() => {
      (globalThis as WithNotice).pretendNotice?.onClick();
    });
    const isVisible = () =>
      app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isVisible());
    expect(await isVisible()).toBe(true);
    await expect(page.getByText('Which colour should the button have?')).toBeVisible();
  } finally {
    await running.close();
    await removeDataFolder(dataFolder);
  }
});
