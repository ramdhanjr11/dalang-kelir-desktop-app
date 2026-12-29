import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { addProject, createRepository, launchApp } from './launch-app';

const PASSWORD = 'a pretend password';

test('moves settings to another computer in an encrypted file', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dalang-backup-'));
  const file = join(base, 'backup.dalang');
  try {
    const first = await launchApp(join(base, 'first'));
    await addProject(first, await createRepository(base));
    await first.app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = () => Promise.resolve({ canceled: false, filePath });
    }, file);
    await first.page.getByRole('button', { name: 'Backup' }).click();
    await first.page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await first.page.getByLabel('Password again').fill(PASSWORD);
    await first.page.getByRole('button', { name: 'Save encrypted backup' }).click();
    await expect(first.page.getByText('Encrypted backup saved as backup.dalang.')).toBeVisible();
    await first.close();
    expect(await readFile(file, 'utf8')).not.toContain('Online store');

    const second = await launchApp(join(base, 'second'));
    await second.app.evaluate(({ dialog }, path) => {
      dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [path] });
    }, file);
    await second.page.getByRole('button', { name: 'Backup' }).click();
    await second.page.getByRole('button', { name: 'Choose file' }).click();
    await second.page.getByLabel('Password').fill(PASSWORD);
    await second.page.getByRole('button', { name: 'Show what is in it' }).click();
    await second.page.getByRole('button', { name: 'Import' }).click();
    await expect(second.page.getByRole('heading', { name: 'Online store' })).toBeVisible();
    await second.close();
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});
