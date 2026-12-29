import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { VaultStatus } from '../../../shared/vault';
import { App } from '../../app/App';
import { installFakeDalang } from '../../test/fake-dalang';

const PASSWORD = 'a pretend password';
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

async function openVault(status: VaultStatus) {
  const dalang = installFakeDalang();
  const become = (next: VaultStatus) => {
    dalang.getVault.mockResolvedValue({ ok: true, value: { status: next, accounts: [] } });
  };
  become(status);
  render(<App />);
  await screen.findByRole('heading', { name: 'Online store' });
  await press('Vault');
  await screen.findByRole('heading', { name: 'Vault', level: 1 });
  return { dalang, become };
}

it('creates the Vault only with a long password that was typed twice', async () => {
  const { dalang } = await openVault('empty');
  await userEvent.type(screen.getByLabelText('Password'), PASSWORD);
  await press('Create the Vault');
  expect(screen.queryByText('The two passwords are not the same.')).not.toBeNull();
  expect(dalang.createVault).not.toHaveBeenCalled();
  await userEvent.type(screen.getByLabelText('Password again'), PASSWORD);
  await press('Create the Vault');
  expect(dalang.createVault).toHaveBeenCalledWith({ password: PASSWORD });
});

it('says when the password is wrong, and then unlocks', async () => {
  const { dalang, become } = await openVault('locked');
  await press('Unlock');
  expect(screen.queryByText('Enter the password first.')).not.toBeNull();
  dalang.unlockVault.mockResolvedValueOnce({ ok: false, reason: 'wrong_password' });
  await userEvent.type(screen.getByLabelText('Password'), PASSWORD);
  await press('Unlock');
  expect(await screen.findByText(/^The password is wrong/)).not.toBeNull();
  await press('Unlock');
  become('open');
  dalang.announceChange();
  expect(await screen.findByRole('heading', { name: 'The Vault is unlocked' })).not.toBeNull();
  await press('Lock now');
  expect(dalang.lockVault).toHaveBeenCalledOnce();
});

it('deletes all keys only after a clear yes', async () => {
  const { dalang } = await openVault('locked');
  await press('Forgot the password?');
  expect(dalang.startVaultOver).not.toHaveBeenCalled();
  await press('Close');
  await press('Forgot the password?');
  await press('Delete all keys');
  expect(dalang.startVaultOver).toHaveBeenCalledOnce();
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

it('offers to start over when the keys cannot be read', async () => {
  await openVault('unreadable');
  expect(screen.queryByRole('heading', { name: /cannot be opened/ })).not.toBeNull();
  expect(screen.queryByRole('button', { name: 'Start over' })).not.toBeNull();
});
