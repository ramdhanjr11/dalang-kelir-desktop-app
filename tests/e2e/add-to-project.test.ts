import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { runGit } from '../../src/main/platform/git';
import {
  addProject,
  createDataFolder,
  createRepository,
  launchApp,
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
  await page.getByLabel('Message to Dalang').fill('Price filter');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Full board' }).click();
  await page.getByRole('button', { name: 'Show finished tasks (1)' }).click();
});

test.afterEach(async () => {
  await running.close();
  await removeDataFolder(dataFolder);
});

const openFinished = () => page.getByRole('button', { name: /^Price filter/ }).click();
const shoot = async (name: string) => {
  const folder = process.env['SHOTS'];
  if (folder) await page.screenshot({ path: join(folder, `${name}.png`) });
};

test('adds finished work to the project folder', async () => {
  await openFinished();
  const add = page.getByRole('button', { name: 'Add to project' });
  await expect(add).toBeVisible();
  expect(existsSync(join(project, 'result.txt'))).toBe(false);
  await shoot('add-ready');
  await add.click();
  await expect(page.getByText(/^The work is in your project now/)).toBeVisible();
  await expect(page.getByText('This work is in your project.')).toBeVisible();
  await shoot('add-done');
  expect(existsSync(join(project, 'result.txt'))).toBe(true);
  expect(await runGit(project, 'log', '-1', '--format=%s')).toBe('Price filter');
  expect(readdirSync(`${dataFolder}-worktrees`)).toEqual([]);
});

test('explains a conflict and leaves the project alone', async () => {
  writeFileSync(join(project, 'result.txt'), 'Mine');
  await runGit(project, 'add', '--all');
  await runGit(project, 'commit', '--quiet', '--message', 'Mine');
  await openFinished();
  await expect(page.getByText('This cannot be added by itself')).toBeVisible();
  await shoot('add-conflict');
  await expect(page.getByRole('button', { name: 'Add to project' })).toHaveCount(0);
  expect(await runGit(project, 'log', '-1', '--format=%s')).toBe('Mine');
});
