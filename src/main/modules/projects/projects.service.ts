import { randomUUID } from 'node:crypto';
import type { Project } from '../../../shared/board';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';

export interface ProjectService {
  list: () => Project[];
  get: (projectId: string) => Project;
  add: (input: { name: string; folder: string }) => Project;
}

interface Dependencies {
  bus: EventBus;
  isFolder: (path: string) => boolean;
}

export function createProjectService({ bus, isFolder }: Dependencies): ProjectService {
  const projects = new Map<string, Project>();
  bus.follow(({ type, projectId, payload }) => {
    if (type === 'project.added') projects.set(projectId, { id: projectId, ...payload });
  });

  const get = (projectId: string) => {
    const project = projects.get(projectId);
    if (!project) throw new Refusal('not_found');
    return project;
  };

  return {
    get,
    list: () => [...projects.values()],
    add: ({ name, folder }) => {
      const isTaken = [...projects.values()].some(
        (project) => project.name.toLowerCase() === name.toLowerCase(),
      );
      if (isTaken) throw new Refusal('name_taken');
      if (!isFolder(folder)) throw new Refusal('folder_missing');
      const projectId = randomUUID();
      bus.record({ type: 'project.added', version: 1, projectId, payload: { name, folder } });
      return get(projectId);
    },
  };
}
