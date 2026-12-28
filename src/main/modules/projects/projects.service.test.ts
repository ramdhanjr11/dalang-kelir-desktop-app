import { expect, it } from 'vitest';
import { createMemoryBus } from '../../test/create-memory-bus';
import { createProjectService } from '.';

const createService = () =>
  createProjectService({ bus: createMemoryBus(), isFolder: (path) => path === 'C:/store' });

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
