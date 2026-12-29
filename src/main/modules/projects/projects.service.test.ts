import { expect, it } from 'vitest';
import { createMemoryBus } from '../../test/create-memory-bus';
import { createProjectService } from '.';

const createService = () =>
  createProjectService({
    bus: createMemoryBus(),
    isFolder: (path) => path === 'C:/store',
    isCurrent: () => true,
  });

it('adds a project', () => {
  const projects = createService();
  const project = projects.add({ name: 'Store', folder: 'C:/store' });
  expect(projects.list()).toEqual([project]);
  expect(projects.get(project.id)).toEqual(project);
});

it('refuses a name that is taken, also in other letters', () => {
  const projects = createService();
  projects.add({ name: 'Store', folder: 'C:/store' });
  expect(() => projects.add({ name: 'STORE', folder: 'C:/store' })).toThrow('name_taken');
});

it('refuses a folder that does not exist', () => {
  expect(() => createService().add({ name: 'Store', folder: 'C:/missing' })).toThrow(
    'folder_missing',
  );
});

it('pins the first three projects, and lets go of the oldest for a fourth', () => {
  const projects = createService();
  const ids = ['A', 'B', 'C', 'D'].map((name) => projects.add({ name, folder: 'C:/store' }).id);
  const listPinned = () => ids.map((id) => projects.isPinned(id));
  expect(listPinned()).toEqual([true, true, true, false]);
  projects.pin(ids[3] ?? '', true);
  expect(listPinned()).toEqual([false, true, true, true]);
  projects.pin(ids[1] ?? '', false);
  expect(listPinned()).toEqual([false, false, true, true]);
});
