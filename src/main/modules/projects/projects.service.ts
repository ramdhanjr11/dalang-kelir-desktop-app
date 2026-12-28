import { randomUUID } from 'node:crypto';
import type { Project } from '../../../shared/board';
import type { NewEvent } from '../../../shared/events';
import { PINNED_LIMIT } from '../../../shared/project';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';

export interface ProjectService {
  list: () => Project[];
  get: (projectId: string) => Project;
  /** A project from a backup keeps its id. */
  add: (input: { id?: string; name: string; folder: string }) => Project;
  isPinned: (projectId: string) => boolean;
  /** Pinning one too many lets go of the one that was pinned first. */
  pin: (projectId: string, isPinned: boolean) => void;
}

interface Dependencies {
  bus: EventBus;
  isFolder: (path: string) => boolean;
}

const createPin = (projectId: string, isPinned: boolean): NewEvent => ({
  type: 'project.pinned',
  version: 1,
  projectId,
  payload: { isPinned },
});

export function createProjectService({ bus, isFolder }: Dependencies): ProjectService {
  const projects = new Map<string, Project>();
  const pinned = new Set<string>();
  bus.follow(({ type, projectId, payload }) => {
    if (type === 'project.added') projects.set(projectId, { id: projectId, ...payload });
    if (type !== 'project.pinned') return;
    if (payload.isPinned) pinned.add(projectId);
    else pinned.delete(projectId);
  });

  const get = (projectId: string) => {
    const project = projects.get(projectId);
    if (!project) throw new Refusal('not_found');
    return project;
  };

  return {
    get,
    list: () => [...projects.values()],
    isPinned: (projectId) => pinned.has(projectId),
    pin: (projectId, isPinned) => {
      get(projectId);
      if (pinned.has(projectId) === isPinned) return;
      const [oldest] = pinned;
      const isFull = isPinned && pinned.size >= PINNED_LIMIT && oldest !== undefined;
      bus.record(...(isFull ? [createPin(oldest, false)] : []), createPin(projectId, isPinned));
    },
    add: ({ id: projectId = randomUUID(), name, folder }) => {
      const isTaken = [...projects.values()].some(
        (project) => project.name.toLowerCase() === name.toLowerCase(),
      );
      if (isTaken) throw new Refusal('name_taken');
      if (!isFolder(folder)) throw new Refusal('folder_missing');
      bus.record({ type: 'project.added', version: 1, projectId, payload: { name, folder } });
      if (pinned.size < PINNED_LIMIT) bus.record(createPin(projectId, true));
      return get(projectId);
    },
  };
}
