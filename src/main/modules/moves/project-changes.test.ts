import { beforeEach, expect, it } from 'vitest';
import { createAgentSetup } from '../../test/create-agent-setup';

let setup: ReturnType<typeof createAgentSetup>;
let id: string;
beforeEach(() => {
  setup = createAgentSetup();
  id = setup.projectId;
});

const names = () => setup.projects.list().map(({ name }) => name);

it('renames a project and changes its folder, also after the app starts again', async () => {
  await setup.projectChanges.save({ id, name: 'Shop', folder: 'D:/shop' });
  const again = createAgentSetup(setup.database);
  expect(again.projects.get(id)).toEqual({ id, name: 'Shop', folder: 'D:/shop' });
});

it('allows its own name in other letters, but not the name of another project', async () => {
  setup.projects.add({ name: 'Blog', folder: 'C:/blog' });
  const { folder } = setup.projects.get(id);
  await setup.projectChanges.save({ id, name: 'STORE', folder });
  await expect(setup.projectChanges.save({ id, name: 'blog', folder: 'D:/x' })).rejects.toThrow(
    'name_taken',
  );
  expect(setup.projects.get(id)).toEqual({ id, name: 'STORE', folder });
});

it('neither changes the folder nor archives while an agent works, but renames', async () => {
  const ref = setup.addTask('Cart');
  await setup.supervisor.start(ref);
  const { folder } = setup.projects.get(id);
  await expect(setup.projectChanges.save({ id, name: 'Shop', folder: 'D:/x' })).rejects.toThrow(
    'still_working',
  );
  await expect(setup.projectChanges.archive(id)).rejects.toThrow('still_working');
  await setup.projectChanges.save({ id, name: 'Shop', folder });
  expect(names()).toEqual(['Shop']);
  await setup.supervisor.pause(ref);
  await setup.projectChanges.archive(id);
  expect(names()).toEqual([]);
});

it('runs nothing in the archive, keeps the history and comes back', async () => {
  const ref = setup.addTask('Cart');
  await setup.projectChanges.archive(id);
  await expect(setup.supervisor.start(ref)).rejects.toThrow('not_allowed');
  expect(setup.projects.canRun(id)).toBe(false);
  expect(setup.projects.listArchived().map(({ name }) => name)).toEqual(['Store']);
  const today = new Date().toISOString().slice(0, 10);
  expect(setup.reports.read(today).groups).toHaveLength(1);
  setup.projects.setArchived(id, false);
  await setup.supervisor.start(ref);
  expect(setup.board.get(ref).status).toBe('running');
});
