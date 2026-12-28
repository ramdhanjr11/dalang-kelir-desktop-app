import { resolve } from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { defaultRules } from '../../../shared/rules';
import { encryptText } from '../../platform/encrypt-text';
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
  target.backups.import({ mode: 'add', folders: {} });
  expect(target.rules.read(projectId)).toEqual(defaultRules);

  target.backups.choose(file);
  await target.backups.open(PASSWORD);
  target.backups.import({ mode: 'replace', folders: {} });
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
  target.backups.import({ mode: 'add', folders: { [blog?.id ?? '']: folder } });
  expect(target.projects.list()[1]).toEqual({ id: blog?.id, name: 'Blog', folder });
});

it('needs a chosen file, the right password and a real backup', async () => {
  const { backups } = createAgentSetup();
  await expect(backups.open(PASSWORD)).rejects.toThrow('not_found');
  expect(() => {
    backups.import({ mode: 'add', folders: {} });
  }).toThrow('not_found');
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
