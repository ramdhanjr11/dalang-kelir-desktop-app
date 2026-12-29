import { resolve } from 'node:path';
import { describe, beforeEach, expect, it } from 'vitest';
import { defaultRules } from '../../../shared/rules';
import { decryptText, encryptText } from '../../platform/encrypt-text';
import { HOST_KEY } from '../../test/create-pretend-services';
import { writeServerKey } from '../vault';
import { createAgentSetup } from '../../test/create-agent-setup';

const PASSWORD = 'a pretend password';
const repeat = {
  kind: 'repeat' as const,
  title: 'Check issues',
  description: '',
  days: [1],
  time: '08:00',
};
const rules = { ...defaultRules, agentLimit: 2 };

let source: ReturnType<typeof createAgentSetup>;
let file: string;

beforeEach(async () => {
  source = createAgentSetup();
  const { projectId } = source;
  source.rules.set(projectId, rules);
  source.permissions.set(projectId, 'push', 'auto');
  source.schedules.add(projectId, repeat);
  const { taskId } = source.addTask('Secret plan');
  source.schedules.add(projectId, { kind: 'once', taskId, at: '2090-01-01T00:00:00.000Z' });
  file = await source.backups.write(PASSWORD);
});

/** Another computer that already has a project with the same name, and nothing else. */
async function openElsewhere() {
  const target = createAgentSetup();
  target.backups.choose(file);
  return { target, preview: await target.backups.open(PASSWORD) };
}

it('says what is different before anything changes', async () => {
  const { target, preview } = await openElsewhere();
  expect(preview.projects).toEqual([
    {
      id: source.projectId,
      name: 'Store',
      folder: resolve('/store'),
      isNew: false,
      hasFolder: true,
      changes: [
        { kind: 'rules' },
        { kind: 'permission', action: 'push', from: 'deny', to: 'auto' },
        { kind: 'schedules', added: 1, removed: 0 },
      ],
    },
  ]);
  expect(target.permissions.read(target.projectId).push).toBe('deny');
});

it('only adds what is missing, or replaces the settings too', async () => {
  const { target } = await openElsewhere();
  const { projectId } = target;
  target.schedules.add(projectId, { ...repeat, time: '09:00' });
  await target.backups.import({ mode: 'add', folders: {}, hasKeys: false });
  expect(target.rules.read(projectId)).toEqual(defaultRules);

  target.backups.choose(file);
  await target.backups.open(PASSWORD);
  await target.backups.import({ mode: 'replace', folders: {}, hasKeys: false });
  expect(target.rules.read(projectId)).toEqual(rules);
  expect(target.permissions.read(projectId).push).toBe('auto');
  expect(target.schedules.read(projectId).map(({ plan }) => plan)).toEqual([repeat]);
  expect(target.projects.list()).toHaveLength(1);

  target.backups.choose(file);
  expect((await target.backups.open(PASSWORD)).projects[0]?.changes).toEqual([]);
});

it('adds a new project with its settings, in another folder if needed', async () => {
  source.projects.add({ name: 'Blog', folder: resolve('/blog') });
  file = await source.backups.write(PASSWORD);
  const { target, preview } = await openElsewhere();
  const blog = preview.projects[1];
  expect(blog).toMatchObject({ name: 'Blog', isNew: true, changes: [] });
  const folder = resolve('/elsewhere');
  await target.backups.import({
    mode: 'add',
    folders: { [blog?.id ?? '']: folder },
    hasKeys: false,
  });
  expect(target.projects.list()[1]).toEqual({ id: blog?.id, name: 'Blog', folder });
});

it('needs a chosen file, the right password and a real backup', async () => {
  const { backups } = createAgentSetup();
  await expect(backups.open(PASSWORD)).rejects.toThrow('not_found');
  await expect(backups.import({ mode: 'add', folders: {}, hasKeys: false })).rejects.toThrow(
    'not_found',
  );
  backups.choose(file);
  await expect(backups.open('wrong')).rejects.toThrow('wrong_password');
  backups.choose(await encryptText('{"version":1}', PASSWORD));
  await expect(backups.open(PASSWORD)).rejects.toThrow('not_a_backup');
});

it('refuses a permission that the app would never give', async () => {
  const { projectId, projects } = source;
  const permissions = { push: 'ask', command: 'auto', delete: 'deny' };
  const project = { ...projects.get(projectId), rules, permissions, repeats: [] };
  const backup = { version: 1, createdAt: new Date().toISOString(), computer: 'Laptop' };
  const { backups } = createAgentSetup();
  backups.choose(await encryptText(JSON.stringify({ ...backup, projects: [project] }), PASSWORD));
  await expect(backups.open(PASSWORD)).rejects.toThrow('not_a_backup');
});

describe('keys of accounts', () => {
  const KEY = 'key-of-me';
  const keyOf = (setup: typeof source, id = '') =>
    setup.keys.use(id, (key) => Promise.resolve(key));

  beforeEach(async () => {
    await source.keys.create(PASSWORD);
    await source.accounts.connect('Work', KEY);
    const server = writeServerKey({ hostKey: HOST_KEY });
    const address = 'ssh://deploy@web.example.com:22';
    await source.accounts.connect('Web server', server, { service: 'ssh', address });
  });

  it('are left out unless they are included, and a server always is', async () => {
    file = await source.backups.write(PASSWORD);
    expect((await openElsewhere()).preview.accounts).toEqual([]);
    file = await source.backups.write(PASSWORD, true);
    const { preview } = await openElsewhere();
    expect(preview.accounts).toMatchObject([{ name: 'Work', login: 'me', state: 'new' }]);
    expect(JSON.stringify(preview)).not.toContain(KEY);
    expect(await decryptText(file, PASSWORD)).not.toMatch(/ssh-ed25519|web\.example/);
    await source.keys.lock();
    await expect(source.backups.write(PASSWORD, true)).rejects.toThrow('vault_locked');
  });

  it('come back only when the user wants that, and no project may use them yet', async () => {
    file = await source.backups.write(PASSWORD, true);
    const { target } = await openElsewhere();
    const choice = { mode: 'add' as const, folders: {} };
    await expect(target.backups.import({ ...choice, hasKeys: true })).rejects.toThrow(
      'vault_locked',
    );
    await target.keys.create(PASSWORD);
    await target.backups.import({ ...choice, hasKeys: true });
    const [account] = target.accounts.list();
    expect(account).toMatchObject({ name: 'Work', hasKey: true, access: [] });
    expect(await keyOf(target, account?.id)).toBe(KEY);
  });

  it('stay as they are here unless settings are replaced too', async () => {
    file = await source.backups.write(PASSWORD, true);
    const { target } = await openElsewhere();
    await target.keys.create(PASSWORD);
    await target.accounts.connect('Mine', 'key-of-me-2');
    const id = target.accounts.list()[0]?.id;
    expect((await target.backups.open(PASSWORD)).accounts[0]?.state).toBe('has_key');
    await target.backups.import({ mode: 'add', folders: {}, hasKeys: true });
    expect(await keyOf(target, id)).toBe('key-of-me-2');
    target.backups.choose(file);
    await target.backups.open(PASSWORD);
    await target.backups.import({ mode: 'replace', folders: {}, hasKeys: true });
    expect(await keyOf(target, id)).toBe(KEY);
    expect(target.accounts.list()).toMatchObject([{ name: 'Mine' }]);
  });

  it('get a new id after the account was disconnected', async () => {
    file = await source.backups.write(PASSWORD, true);
    const old = source.accounts.list()[0]?.id ?? '';
    await source.accounts.disconnect(old);
    source.backups.choose(file);
    await source.backups.open(PASSWORD);
    await source.backups.import({ mode: 'add', folders: {}, hasKeys: true });
    const again = source.accounts.list().find(({ name }) => name === 'Work');
    expect(again?.id).not.toBe(old);
    expect(await keyOf(source, again?.id)).toBe(KEY);
  });
});
