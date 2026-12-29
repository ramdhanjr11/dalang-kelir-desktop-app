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
  address: 'https://github.com',
  scheme: 'bearer',
  name: 'Work',
  login: 'me',
  hasKey: true,
  access: [{ projectId: 'store', repository: 'me/store', levels: firstLevels('github') }],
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
  await press('Connect an account');
  await press('Connect');
  expect(screen.queryByText('Paste a token first.')).not.toBeNull();
  dalang.connectAccount.mockResolvedValueOnce({ ok: false, reason: 'key_refused' });
  await userEvent.type(screen.getByLabelText('Token'), 'pretend-token');
  await press('Connect');
  expect(await screen.findByText(/did not accept this token/)).not.toBeNull();
  await press('Connect');
  expect(dalang.connectAccount).toHaveBeenCalledWith(
    expect.objectContaining({ service: 'github', name: 'GitHub', token: 'pretend-token' }),
  );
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
  dalang.allowAccount.mockResolvedValue({ ok: false, reason: 'no_repository_there' });
  await press('Allow Work in this project');
  expect(await screen.findByText(/has no repository at this service/)).not.toBeNull();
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

it('connects another service with its address, and offers only what it supports', async () => {
  const address = 'https://api.example.com';
  const levels = firstLevels('other');
  const access = [{ projectId: 'store', repository: address, levels }];
  const other: Account = { ...account, service: 'other', address, name: 'Unity', access };
  const dalang = await openVault([other]);
  const group = within(screen.getByRole('radiogroup', { name: 'Send changes, Unity' }));
  expect(group.queryByRole('radio', { name: 'Auto' })).toBeNull();
  expect(screen.queryByRole('radiogroup', { name: 'Create issues, Unity' })).toBeNull();

  await press('Connect an account');
  await userEvent.click(screen.getByRole('radio', { name: 'Other' }));
  await userEvent.type(screen.getByLabelText('Name in Dalang Kelir'), 'Host');
  await userEvent.type(screen.getByLabelText('Address'), 'http://api.example.com');
  await userEvent.click(screen.getByRole('radio', { name: 'ID and secret' }));
  await userEvent.type(
    screen.getByLabelText('Token', { selector: '[type=password]' }),
    'id:pretend',
  );
  await press('Connect');
  expect(screen.queryByText(/^Give the full address/)).not.toBeNull();
  await userEvent.clear(screen.getByLabelText('Address'));
  await userEvent.type(screen.getByLabelText('Address'), address);
  await press('Connect');
  expect(dalang.connectAccount).toHaveBeenCalledExactlyOnceWith({
    service: 'other',
    name: 'Host',
    address,
    scheme: 'basic',
    token: 'id:pretend',
  });
});

it('connects a server only after its fingerprint is confirmed', async () => {
  const dalang = await openVault([]);
  await press('Connect an account');
  await userEvent.click(screen.getByRole('radio', { name: 'SSH' }));
  await userEvent.type(screen.getByLabelText('Name in Dalang Kelir'), 'Web server');
  await userEvent.type(screen.getByLabelText('Username'), 'deploy');
  await press('Check the server');
  expect(screen.queryByText(/^Give the address of the server/)).not.toBeNull();
  await userEvent.type(screen.getByLabelText('Server'), 'web.example.com');
  await press('Choose a key file');
  await press('Check the server');
  expect(await screen.findByText('SHA256:pretend')).not.toBeNull();
  expect(dalang.connectAccount).not.toHaveBeenCalled();
  await press('It matches, connect');
  expect(dalang.connectAccount).toHaveBeenCalledExactlyOnceWith({
    service: 'ssh',
    name: 'Web server',
    server: { host: 'web.example.com', port: 22, user: 'deploy' },
    hostKey: `ssh-ed25519 ${'A'.repeat(68)}`,
    keyFile: 'C:/keys/deploy',
  });
});

it('allows a server only with a folder', async () => {
  const address = 'ssh://deploy@web.example.com:22';
  const dalang = await openVault([{ ...account, service: 'ssh', address, access: [] }]);
  await press('Allow Work in this project');
  expect(screen.queryByText(/^Give a full path/)).not.toBeNull();
  await userEvent.type(screen.getByLabelText('Allowed folder on the server'), '/srv/store/');
  await press('Allow Work in this project');
  expect(dalang.allowAccount).toHaveBeenCalledExactlyOnceWith({
    accountId: 'one',
    projectId: 'store',
    folder: '/srv/store',
  });
});
