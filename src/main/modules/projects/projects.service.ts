import { randomUUID } from 'node:crypto';
import type { Project } from '../../../shared/board';
import type { NewEvent } from '../../../shared/events';
import { PINNED_LIMIT } from '../../../shared/project';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import { ProjectState } from './project-state';

export interface ProjectService {
  list: () => Project[];
  get: (projectId: string) => Project;
  /** The computer where the agents of this project run. */
  findHome: (projectId: string) => { computerId: string; isHere: boolean };
  /** Refuses what only works where the files and the agents are. */
  checkHere: (projectId: string) => void;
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

const isSameName = (one: string, other: string) => one.toLowerCase() === other.toLowerCase();

export function createProjectService({ bus, isFolder }: Dependencies): ProjectService {
  const state = new ProjectState();
  const { projects, pinned, homes } = state;
  bus.follow(state);

  const get = (projectId: string) => {
    const project = projects.get(projectId);
    if (!project) throw new Refusal('not_found');
    return project;
  };

  const { deviceId } = bus.saved;
  const findHome = (projectId: string) => {
    const computerId = homes.get(projectId) ?? deviceId;
    return { computerId, isHere: computerId === deviceId };
  };

  const pin = (projectId: string, isPinned: boolean) => {
    get(projectId);
    if (pinned.has(projectId) === isPinned) return;
    const [oldest] = pinned;
    const isFull = isPinned && pinned.size >= PINNED_LIMIT && oldest !== undefined;
    bus.record(...(isFull ? [createPin(oldest, false)] : []), createPin(projectId, isPinned));
  };

  return {
    get,
    findHome,
    checkHere: (projectId) => {
      if (!findHome(projectId).isHere) throw new Refusal('other_computer');
    },
    list: () => [...projects.values()],
    isPinned: (projectId) => pinned.has(projectId),
    pin,
    add: ({ id: projectId = randomUUID(), name, folder }) => {
      const isTaken = [...projects.values()].some((one) => isSameName(one.name, name));
      if (isTaken) throw new Refusal('name_taken');
      if (!isFolder(folder)) throw new Refusal('folder_missing');
      bus.record({ type: 'project.added', version: 1, projectId, payload: { name, folder } });
      if (pinned.size < PINNED_LIMIT) bus.record(createPin(projectId, true));
      return get(projectId);
    },
  };
}
