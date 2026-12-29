import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { Computer, SyncStatus } from '../../../shared/sync';
import { App } from '../../app/App';
import { createBoard, installFakeDalang } from '../../test/fake-dalang';

const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const computers: Computer[] = [
  { id: 'a', name: 'DESK', isThis: true },
  { id: 'b', name: 'LAPTOP', isThis: false },
];

async function openComputers(status: SyncStatus) {
  const dalang = installFakeDalang();
  const value = { status, computers: status === 'ready' ? computers : [] };
  dalang.getSync.mockResolvedValue({ ok: true, value });
  render(<App />);
  await screen.findByRole('heading', { name: 'Online store' });
  await press('Computers');
  await screen.findByRole('heading', { name: 'Computers', level: 1 });
  return dalang;
}

it('starts with the Google code on the first computer', async () => {
  const dalang = await openComputers('off');
  await press('Sign in with Google');
  expect(screen.queryByText('Paste the Google code first.')).not.toBeNull();
  dalang.startSync.mockResolvedValueOnce({ ok: false, reason: 'secret_refused' });
  await userEvent.type(screen.getByLabelText('Google code'), 'pretend');
  await press('Sign in with Google');
  expect(dalang.startSync).toHaveBeenCalledWith({ secret: 'pretend' });
  await screen.findByText(/Google did not accept this code/);
});

it('joins with a recovery key and can stop waiting for the browser', async () => {
  const dalang = await openComputers('off');
  dalang.joinSync.mockReturnValueOnce(new Promise(() => undefined));
  await userEvent.click(screen.getByRole('radio', { name: 'I have a recovery key' }));
  await userEvent.type(screen.getByLabelText('Recovery key'), 'DK1.pretend');
  await press('Sign in with Google');
  expect(dalang.joinSync).toHaveBeenCalledWith({ recoveryKey: 'DK1.pretend' });
  expect(screen.queryByText(/Finish the sign-in in your browser/)).not.toBeNull();
  await press('Cancel');
  expect(dalang.cancelSignIn).toHaveBeenCalled();
});

it('removes another computer only after a question, and never this one', async () => {
  const dalang = await openComputers('ready');
  expect(dalang.checkSync).toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Remove DESK' })).toBeNull();
  await press('Remove LAPTOP');
  expect(dalang.removeComputer).not.toHaveBeenCalled();
  await press('Remove');
  expect(dalang.removeComputer).toHaveBeenCalledWith({ computerId: 'b' });
  await screen.findByText('LAPTOP is removed. Save the new recovery key.');
});

it('copies the recovery key without showing it', async () => {
  const dalang = await openComputers('ready');
  await press('Copy recovery key');
  expect(dalang.copyRecoveryKey).toHaveBeenCalled();
  await screen.findByText('Recovery key copied. Paste it in your password manager.');
});

it('shows what was changed on two computers until it was checked', async () => {
  const dalang = installFakeDalang();
  dalang.getConflicts.mockResolvedValue({
    ok: true,
    value: [
      { about: 'priority', projectName: 'Online store', taskTitle: 'Cart crash', usedFrom: 'DESK' },
    ],
  });
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: /^Computers/ }));
  await screen.findByText('Online store: priority of Cart crash');
  expect(screen.queryByText('In use: the change from DESK')).not.toBeNull();
  await press('I have checked them');
  expect(dalang.hideConflicts).toHaveBeenCalled();
});

it('follows a project of another computer without talking to its Dalang', async () => {
  const dalang = installFakeDalang();
  const board = { ...createBoard(), elsewhere: { computer: 'LAPTOP', isReleased: false } };
  dalang.getBoard.mockResolvedValue({ ok: true, value: board });
  render(<App />);
  await screen.findByText(/run on LAPTOP/);
  expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
});

it('can be opened before there is a project', async () => {
  const dalang = installFakeDalang();
  dalang.listProjects.mockResolvedValue({ ok: true, value: [] });
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Computers' }));
  await screen.findByRole('heading', { name: 'Computers', level: 1 });
});

it('shares keys only after the user switched it on', async () => {
  const dalang = installFakeDalang();
  const computers = [{ id: 'a', name: 'DESK', isThis: true }];
  dalang.getSync.mockResolvedValue({ ok: true, value: { status: 'ready', computers } });
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Computers' }));
  const group = await screen.findByRole('radiogroup', { name: 'API keys of accounts' });
  expect(within(group).getByLabelText<HTMLInputElement>('Only here').checked).toBe(true);
  await userEvent.click(within(group).getByLabelText('Share'));
  expect(dalang.shareKeys).toHaveBeenCalledWith({ isOn: true });
});

it('leads to the Vault while it is locked', async () => {
  await openComputers('locked');
  await press('Open the Vault');
  await screen.findByRole('heading', { name: 'Vault', level: 1 });
});

it('signs in again', async () => {
  const dalang = await openComputers('signed_out');
  await press('Sign in with Google');
  await waitFor(() => {
    expect(dalang.signInAgain).toHaveBeenCalled();
  });
});

it('takes the new recovery key after a change', async () => {
  const dalang = await openComputers('key_changed');
  await userEvent.type(screen.getByLabelText('Recovery key'), 'DK1.new');
  await press('Use this key');
  expect(dalang.enterNewKey).toHaveBeenCalledWith({ recoveryKey: 'DK1.new' });
});

it.each([
  ['missing', 'The data in Google Drive is gone'],
  ['offline', 'Google Drive did not answer'],
] as const)('says what to do when the state is %s', async (status, title) => {
  const dalang = await openComputers(status);
  expect(screen.queryByRole('heading', { name: title })).not.toBeNull();
  dalang.checkSync.mockClear();
  await press('Try again');
  expect(dalang.checkSync).toHaveBeenCalled();
  await press('Disconnect this computer');
  expect(dalang.leaveSync).not.toHaveBeenCalled();
});
