import { randomUUID } from 'node:crypto';
import { beforeEach, expect, it, vi } from 'vitest';
import type { AppEvent } from '../../../shared/events';
import { createAgentSetup } from '../../test/create-agent-setup';

const PASSWORD = 'a pretend password';
const KEY = 'key-of-me';
let setup: ReturnType<typeof createAgentSetup>;
let accountId: string;
let log: AppEvent[];
const here = () => ({ projectId: setup.projectId, accountId });

beforeEach(async () => {
  setup = createAgentSetup();
  log = [];
  setup.bus.onRecorded((events) => log.push(...events));
  await setup.keys.create(PASSWORD);
  await setup.accounts.connect('Work', KEY);
  accountId = setup.accounts.list()[0]?.id ?? '';
});

it('connects an account that no project may use yet, and never logs its key', () => {
  expect(setup.accounts.list()).toEqual([
    {
      id: accountId,
      service: 'github',
      address: 'https://github.com',
      scheme: 'bearer',
      name: 'Work',
      login: 'me',
      access: [],
      hasKey: true,
    },
  ]);
  expect(JSON.stringify(log)).not.toContain(KEY);
  expect(setup.accounts.listFor(setup.projectId)).toEqual([]);
});

it('refuses a wrong key, a taken name, and connecting while locked', async () => {
  const { accounts, keys } = setup;
  await expect(accounts.connect('Other', 'wrong')).rejects.toThrow('key_refused');
  await expect(accounts.connect('work', KEY)).rejects.toThrow('account_name_taken');
  await keys.lock();
  await expect(accounts.connect('Other', KEY)).rejects.toThrow('vault_locked');
  expect(accounts.list()).toHaveLength(1);
});

it('gives the key only to a project that may use it, for its own repository', async () => {
  const { accounts, projects, projectId } = setup;
  const other = projects.add({ name: 'Blog', folder: 'C:/blog' }).id;
  await accounts.allow(here(), 'C:/store');
  const read = (project: string) =>
    accounts.use({ projectId: project, accountId }, (access) => Promise.resolve(access));
  expect(await read(projectId)).toEqual({
    key: KEY,
    address: 'https://github.com',
    scheme: 'bearer',
    repository: 'me/store',
  });
  expect(() => read(other)).toThrow('not_allowed');
  expect(accounts.findLevel({ projectId: other, accountId }, 'read_issues')).toBe('deny');
});

it('keeps levels per project, and loses them with the access', async () => {
  const { accounts } = setup;
  expect(() => {
    accounts.setLevel(here(), 'create_issue', 'auto');
  }).toThrow('not_allowed');
  await accounts.allow(here(), 'C:/store');
  expect(accounts.findLevel(here(), 'create_issue')).toBe('ask');
  accounts.setLevel(here(), 'create_issue', 'auto');
  expect(accounts.findLevel(here(), 'create_issue')).toBe('auto');
  accounts.removeAccess(here());
  expect(accounts.findLevel(here(), 'create_issue')).toBe('deny');
  await accounts.allow(here(), 'C:/store');
  expect(accounts.findLevel(here(), 'create_issue')).toBe('ask');
});

it('asks instead of going on by itself while the keys are locked', async () => {
  await setup.accounts.allow(here(), 'C:/store');
  expect(setup.accounts.findLevel(here(), 'read_issues')).toBe('auto');
  await setup.keys.lock();
  expect(setup.accounts.findLevel(here(), 'read_issues')).toBe('ask');
});

it('replaces a key only with one of the same account', async () => {
  const { accounts } = setup;
  await accounts.allow(here(), 'C:/store');
  await expect(accounts.replaceKey(accountId, 'key-of-you')).rejects.toThrow('other_account');
  await accounts.replaceKey(accountId, 'key-of-me-2');
  const key = await accounts.use(here(), (access) => Promise.resolve(access.key));
  expect(key).toBe('key-of-me-2');
});

it('deletes the key with the account, and keeps the account when starting over', async () => {
  const { accounts, keys } = setup;
  await accounts.allow(here(), 'C:/store');
  await accounts.disconnect(accountId);
  expect(accounts.list()).toEqual([]);
  await expect(keys.use(accountId, (key) => Promise.resolve(key))).rejects.toThrow('not_found');
  await accounts.connect('Again', KEY);
  await accounts.startOver();
  expect(accounts.list()).toMatchObject([{ name: 'Again', hasKey: false }]);
  expect(await keys.readStatus()).toBe('empty');
  await keys.create(PASSWORD);
  const [again] = accounts.list();
  await accounts.replaceKey(again?.id ?? '', KEY);
  expect(accounts.list()).toMatchObject([{ hasKey: true }]);
});

it('says that the key of an account from another computer is missing', async () => {
  const { accounts, keys } = setup;
  await accounts.allow(here(), 'C:/store');
  await keys.delete(accountId);
  expect(accounts.findLevel(here(), 'read_issues')).toBe('ask');
  expect(() => accounts.use(here(), () => Promise.resolve())).toThrow('key_missing');
});

it('deletes the key when another computer disconnects the account', async () => {
  const { bus, keys } = setup;
  bus.merge([
    {
      id: 'ffffffff-0001-7000-8000-000000000000',
      deviceId: randomUUID(),
      createdAt: new Date().toISOString(),
      projectId: 'app',
      type: 'account.disconnected',
      version: 1,
      payload: { accountId },
    },
  ]);
  await vi.waitFor(() => {
    expect(keys.has(accountId)).toBe(false);
  });
});
