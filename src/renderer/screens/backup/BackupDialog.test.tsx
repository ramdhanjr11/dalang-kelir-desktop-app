import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { BackupPreview } from '../../../shared/backup';
import { App } from '../../app/App';
import { installFakeDalang } from '../../test/fake-dalang';

const PASSWORD = 'a pretend password';
const preview: BackupPreview = {
  createdAt: '2026-01-05T08:00:00.000Z',
  computer: 'Laptop',
  projects: [
    {
      id: 'store',
      name: 'Online store',
      folder: 'C:/store',
      isNew: false,
      hasFolder: true,
      changes: [
        { kind: 'permission', action: 'push', from: 'ask', to: 'auto' },
        { kind: 'schedules', added: 2, removed: 1 },
      ],
    },
    { id: 'blog', name: 'Blog', folder: 'D:/blog', isNew: true, hasFolder: false, changes: [] },
  ],
  accounts: [{ id: 'one', service: 'github', name: 'Work', login: 'me', state: 'has_key' }],
};
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

async function openBackup() {
  const dalang = installFakeDalang();
  render(<App />);
  await screen.findByRole('heading', { name: 'Online store' });
  await press('Backup');
  return dalang;
}

async function openPreview() {
  const dalang = await openBackup();
  dalang.openBackup.mockResolvedValue({ ok: true, value: preview });
  await userEvent.click(screen.getByRole('radio', { name: 'Import' }));
  await press('Choose file');
  await userEvent.type(await screen.findByLabelText('Password'), PASSWORD);
  await press('Show what is in it');
  await screen.findByText(/^Made on Laptop/);
  return dalang;
}

it('exports only with a long password that was typed twice', async () => {
  const dalang = await openBackup();
  await userEvent.type(screen.getByLabelText('Password'), 'short');
  await press('Save encrypted backup');
  expect(screen.queryByText('Use at least 12 characters.')).not.toBeNull();
  await userEvent.clear(screen.getByLabelText('Password'));
  await userEvent.type(screen.getByLabelText('Password'), PASSWORD);
  await press('Save encrypted backup');
  expect(screen.queryByText('The two passwords are not the same.')).not.toBeNull();
  expect(dalang.exportBackup).not.toHaveBeenCalled();
  await userEvent.type(screen.getByLabelText('Password again'), PASSWORD);
  await press('Save encrypted backup');
  expect(dalang.exportBackup).toHaveBeenCalledWith({ password: PASSWORD, hasKeys: false });
  await screen.findByText('Encrypted backup saved as dalang-backup.dalang.');
});

it('says that the password is wrong', async () => {
  const dalang = await openBackup();
  dalang.openBackup.mockResolvedValue({ ok: false, reason: 'wrong_password' });
  await userEvent.click(screen.getByRole('radio', { name: 'Import' }));
  await press('Choose file');
  await userEvent.type(await screen.findByLabelText('Password'), 'wrong');
  await press('Show what is in it');
  await screen.findByText('The password is wrong, or the file is damaged.');
});

it('adds a new project once it has a folder', async () => {
  const dalang = await openPreview();
  expect(screen.queryByText('Already here, stays as it is')).not.toBeNull();
  expect(screen.queryByText('Nothing would change.')).not.toBeNull();
  await press('Choose a folder for Blog');
  await press('Import');
  const folders = { blog: 'C:/store' };
  expect(dalang.importBackup).toHaveBeenCalledWith({ mode: 'add', folders, hasKeys: false });
  await screen.findByText('Backup imported.');
});

it('shows every setting that is replaced', async () => {
  const dalang = await openPreview();
  await userEvent.click(screen.getByRole('radio', { name: 'Also replace settings' }));
  expect(
    screen.queryByText('Push work: Ask me every time → Always, without asking'),
  ).not.toBeNull();
  expect(screen.queryByText('Repeating schedules: 2 added, 1 removed')).not.toBeNull();
  await press('Import and replace');
  expect(dalang.importBackup).toHaveBeenCalledWith({
    mode: 'replace',
    folders: {},
    hasKeys: false,
  });
});

it('says what happens to a key before it does', async () => {
  const dalang = await openPreview();
  expect(screen.queryByText(/^Work \(GitHub, me\)/)).toBeNull();
  await userEvent.click(screen.getByRole('radio', { name: 'Include' }));
  expect(screen.queryByText('Work (GitHub, me): has a key here, which stays')).not.toBeNull();
  expect(screen.queryByText('Nothing would change.')).not.toBeNull();
  await userEvent.click(screen.getByRole('radio', { name: 'Also replace settings' }));
  expect(screen.queryByText('Work (GitHub, me): its key here is replaced')).not.toBeNull();
  await press('Import and replace');
  const choice = { mode: 'replace', folders: {}, hasKeys: true };
  expect(dalang.importBackup).toHaveBeenCalledWith(choice);
});

it('includes keys in an export only when it is chosen', async () => {
  const dalang = await openBackup();
  await userEvent.click(screen.getByRole('radio', { name: 'Include' }));
  expect(screen.queryByText(/^Anyone with this file and its password/)).not.toBeNull();
  await userEvent.type(screen.getByLabelText('Password'), PASSWORD);
  await userEvent.type(screen.getByLabelText('Password again'), PASSWORD);
  await press('Save encrypted backup');
  expect(dalang.exportBackup).toHaveBeenCalledWith({ password: PASSWORD, hasKeys: true });
});
