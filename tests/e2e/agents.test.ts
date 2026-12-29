import { once } from 'node:events';
import { expect, test, type Page } from '@playwright/test';
import { runGit } from '../../src/main/platform/git';
import {
  addProject,
  addTask,
  createDataFolder,
  createRepository,
  launchApp,
  openCard,
  PRETEND_AGENT_APP,
  removeDataFolder,
  type RunningApp,
} from './launch-app';

let running: RunningApp;
let page: Page;
let dataFolder: string;
let project: string;

test.beforeEach(async () => {
  dataFolder = await createDataFolder();
  project = await createRepository(dataFolder);
  running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  page = running.page;
  await addProject(running, project);
});

test.afterEach(async () => {
  await running.close();
  await removeDataFolder(dataFolder);
});

const cardsIn = (column: string) =>
  page.getByRole('region', { name: column }).getByRole('heading', { level: 3 });

async function startTask(title: string) {
  await addTask(page, title, 'Todo');
  await openCard(page, title);
  await page.getByRole('button', { name: 'Start' }).click();
}

test('finishes a task on its own branch', async () => {
  await startTask('Write a file');
  await expect(page.getByText('1 done, 0 to go, nothing waiting for you')).toBeVisible();
  const branches = await runGit(project, 'branch', '--list', 'dalang/*', '--format=%(refname)');
  expect(await runGit(project, 'show', `${branches}:result.txt`)).toBe('Task: Write a file');
  expect(await runGit(project, 'status', '--porcelain')).toBe('');
});

test('asks, waits for the answer and goes on', async () => {
  await startTask('Question first');
  await expect(page.getByText('Waiting for your answer')).toBeVisible();
  await openCard(page, 'Question first');
  await expect(page.getByText('Which colour do you want?')).toBeVisible();
  await page.getByLabel('Your answer').fill('Blue');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByText('1 done, 0 to go, nothing waiting for you')).toBeVisible();
});

test('runs a command only after a yes', async () => {
  await page.getByRole('button', { name: 'Permissions' }).click();
  await page.getByLabel('Run commands').selectOption('Ask me every time');
  await page.getByRole('button', { name: 'Close' }).click();
  await startTask('Command please');
  const banner = page.getByRole('region', { name: 'Needs your decision' });
  await expect(banner.getByText('git branch made-by-command')).toBeVisible();
  await expect(page.getByText('0 done, 1 to go, 1 waiting for you')).toBeVisible();
  expect(await runGit(project, 'branch', '--list', 'made-by-command')).toBe('');
  await banner.getByRole('button', { name: 'Approve command' }).click();
  await expect(banner).toHaveCount(0);
  await expect(page.getByText('1 done, 0 to go, nothing waiting for you')).toBeVisible();
  expect(await runGit(project, 'branch', '--list', 'made-by-command')).toContain('made-by');
});

test('refuses a command without a permission and logs it', async () => {
  await startTask('Command please');
  await expect(page.getByText('Waiting for your answer')).toBeVisible();
  await openCard(page, 'Command please');
  await page.getByRole('button', { name: 'See the work' }).click();
  await page.getByText('Log', { exact: true }).click();
  const log = page.getByRole('log', { name: 'Log' });
  await expect(log.getByText('git branch made-by-command')).toBeVisible();
  await expect(log.getByText('Refused by the permissions')).toBeVisible();
  expect(await runGit(project, 'branch', '--list', 'made-by-command')).toBe('');
});

test('stops every agent and keeps the progress', async () => {
  await startTask('Slow one');
  await startTask('Slow two');
  await expect(cardsIn('In progress')).toHaveCount(2);
  await page.getByRole('button', { name: 'Stop all agents' }).click();
  await expect(cardsIn('Todo')).toHaveText(['Slow one', 'Slow two']);
  await expect(page.getByRole('button', { name: 'Stop all agents' })).toHaveCount(0);
});

test('brings a task back to Todo after a crash', async () => {
  await startTask('Slow one');
  await expect(cardsIn('In progress')).toHaveCount(1);
  // Playwright holds a launcher, and the app is a process below it.
  const pid = await running.app.evaluate(() => process.pid);
  const gone = once(running.app.process(), 'exit');
  process.kill(pid, 'SIGKILL');
  await gone;
  running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  page = running.page;
  await expect(cardsIn('Todo')).toHaveText(['Slow one']);
  await openCard(page, 'Slow one');
  await page.getByRole('button', { name: 'Go on' }).click();
  // The pretend agent only finishes if it was started again.
  await expect(page.getByText('1 done, 0 to go, nothing waiting for you')).toBeVisible();
});

test('shows the work of an agent and scrolls through a large change', async () => {
  await startTask('Slow work');
  await openCard(page, 'Slow work');
  await page.getByRole('button', { name: 'See the work' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(3);
  const change = page.getByRole('region', { name: 'Changes in large.txt' });
  await change.evaluate((view) => {
    view.scrollTop = view.scrollHeight;
  });
  await expect(change.getByText('4000', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^readme\.txt/ }).click();
  await expect(page.getByText('+Hello again')).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Go on' })).toBeVisible();
});

test('keeps an agent working while another project is open', async () => {
  await startTask('Slow work');
  await page.getByRole('button', { name: 'Add a Dalang' }).click();
  await page.getByLabel('Project name').fill('Blog');
  await page.getByRole('button', { name: 'Choose folder' }).click();
  await page.getByRole('button', { name: 'Create Dalang' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Blog' })).toBeVisible();
  await expect(cardsIn('In progress')).toHaveCount(0);
  await page.getByRole('button', { name: 'All 2' }).click();
  await expect(page.getByText('1 agent running')).toBeVisible();
  await page
    .getByRole('button', { name: /^Online store/ })
    .last()
    .click();
  await expect(cardsIn('In progress')).toHaveText(['Slow work']);
});

test('keeps the rules of a project after a restart and follows them', async () => {
  await page.getByRole('button', { name: 'Rules' }).click();
  await page.getByLabel('Agents working at once').selectOption('1');
  await page.getByLabel('Model of Bima').selectOption('Haiku 5.5');
  await running.close();
  running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  page = running.page;
  await startTask('Slow one');
  await expect(page.getByText('1 of 1')).toBeVisible();
  await startTask('Slow two');
  await expect(page.getByText(/^All places for agents are taken/)).toBeVisible();
});

test('hands running work over to another model', async () => {
  await startTask('Slow page');
  await openCard(page, 'Slow page');
  await page.getByRole('button', { name: 'See the work' }).click();
  await page.getByRole('button', { name: 'Change model or account' }).click();
  await page.getByLabel('Go on with').selectOption('Sonnet 5.6');
  await page.getByRole('button', { name: 'Hand over' }).click();
  await expect(page.getByRole('definition').filter({ hasText: 'Sonnet 5.6' })).toBeVisible();
  await expect(page.getByText(/is on this|has been on this since/)).toBeVisible();
});

test('asks about a schedule that was missed while the app was closed', async () => {
  await page.getByRole('button', { name: 'Rules' }).click();
  await page.getByText('Schedule', { exact: true }).click();
  await page.getByText('Repeat', { exact: true }).click();
  await page.getByLabel('Task to add every time').fill('Slow check');
  await page.getByLabel('Days').selectOption('Every day');
  // An hour ago, so it comes due tomorrow.
  const due = new Date(Date.now() - 60 * 60_000);
  await page.getByLabel('Time', { exact: true }).fill(due.toTimeString().slice(0, 5));
  await page.getByRole('button', { name: 'Add to schedule' }).click();
  await expect(page.getByText(/^Every day at/)).toBeVisible();
  await running.close();

  running = await launchApp(dataFolder, PRETEND_AGENT_APP, '--pretend-tomorrow');
  page = running.page;
  await page.getByRole('button', { name: /^Rules/ }).click();
  await page.getByText('Schedule', { exact: true }).click();
  await expect(page.getByText(/^The time passed while/)).toBeVisible();
  await page.getByRole('button', { name: 'Start Slow check now' }).click();
  await expect(page.getByText(/^The time passed while/)).toHaveCount(0);
  await page.getByRole('button', { name: /^Back to/ }).click();
  await expect(page.getByText('1 of 3', { exact: true })).toBeVisible();
});

test('asks before the window closes while an agent works', async () => {
  const closeWindow = () =>
    running.app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.close();
    });
  const isVisible = () =>
    running.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isVisible());
  await startTask('Slow one');
  await expect(cardsIn('In progress')).toHaveCount(1);
  await closeWindow();
  await page.getByRole('button', { name: 'Keep working' }).click();
  await expect.poll(isVisible).toBe(false);
  await running.app.evaluate(({ app }) => {
    app.emit('second-instance');
  });
  expect(await isVisible()).toBe(true);
  await expect(cardsIn('In progress')).toHaveCount(1);

  await closeWindow();
  const gone = once(running.app.process(), 'exit');
  // The app may be gone before the click has reported back.
  const stop = page.getByRole('button', { name: 'Stop and close' });
  await stop.click().catch(() => undefined);
  await gone;
  running = await launchApp(dataFolder, PRETEND_AGENT_APP);
  page = running.page;
  await expect(cardsIn('Todo')).toHaveText(['Slow one']);
});
