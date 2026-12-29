import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { firstLevels, type Account } from '../../../shared/account';
import type { VaultStatus } from '../../../shared/vault';
import { App } from '../../app/App';
import { installFakeDalang } from '../../test/fake-dalang';

const account: Account = {
  id: 'one',
  service: 'github',
  name: 'Work',
  login: 'me',
  hasKey: true,
  access: [{ projectId: 'store', repository: 'me/store', levels: firstLevels }],
};
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

async function openVault(accounts: Account[], status: VaultStatus = 'open') {
  const dalang = installFakeDalang();
  dalang.getVault.mockResolvedValue({ ok: true, value: { status, accounts } });
  render(<App />);
  await screen.findByRole('heading', { name: 'Online store' });
  await press('Vault');
  await screen.findByRole('heading', { name: 'Connected accounts' });
  return dalang;
}

it('connects an account and explains a refused token', async () => {
  const dalang = await openVault([]);
  await press('Connect GitHub');
  await press('Connect');
  expect(screen.queryByText('Paste a token first.')).not.toBeNull();
  dalang.connectAccount.mockResolvedValueOnce({ ok: false, reason: 'key_refused' });
  await userEvent.type(screen.getByLabelText('Token'), 'pretend-token');
  await press('Connect');
  expect(await screen.findByText(/did not accept this token/)).not.toBeNull();
  await press('Connect');
  expect(dalang.connectAccount).toHaveBeenCalledWith({ name: 'GitHub', token: 'pretend-token' });
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

it('sets Deny, Ask and Auto per action', async () => {
  const dalang = await openVault([account]);
  expect(screen.queryByText('Only the repository me/store')).not.toBeNull();
  const group = within(screen.getByRole('radiogroup', { name: 'Create issues, Work' }));
  expect(group.getByRole<HTMLInputElement>('radio', { name: 'Ask' }).checked).toBe(true);
  await userEvent.click(group.getByRole('radio', { name: 'Deny' }));
  const ref = { accountId: 'one', projectId: 'store' };
  expect(dalang.setAccess).toHaveBeenCalledWith({ ...ref, action: 'create_issue', level: 'deny' });
  await press('Remove access to Work');
  expect(dalang.removeAccess).toHaveBeenCalledWith(ref);
});

it('says why an account cannot be allowed', async () => {
  const dalang = await openVault([{ ...account, access: [] }]);
  expect(screen.queryByText('May not be used in this project')).not.toBeNull();
  dalang.allowAccount.mockResolvedValue({ ok: false, reason: 'no_github_repository' });
  await press('Allow Work in this project');
  expect(await screen.findByText(/has no repository on GitHub/)).not.toBeNull();
});

it('shows which projects lose access, also while locked', async () => {
  const dalang = await openVault([account], 'locked');
  const replace = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Replace the key of Work',
  });
  expect(replace.disabled).toBe(true);
  await press('Disconnect Work');
  expect(screen.queryByText('Agents in Online store lose access to this account.')).not.toBeNull();
  expect(dalang.disconnectAccount).not.toHaveBeenCalled();
  await press('Disconnect');
  expect(dalang.disconnectAccount).toHaveBeenCalledWith({ accountId: 'one' });
});
