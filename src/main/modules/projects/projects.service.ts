import { randomUUID } from 'node:crypto';
import type { Project } from '../../../shared/board';
import { PINNED_LIMIT } from '../../../shared/project';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import { createProjectHomes, type ProjectHomes } from './project-homes';
import { createPin, createProjectEdits, createProjectLists } from './project-edits';
import { ProjectState } from './project-state';

export interface ProjectService extends ProjectHomes {
  /** Without those in the archive. */
  list: () => Project[];
  listArchived: () => Project[];
  /** For history, where archived projects belong too. */
  listAll: () => Project[];
  get: (projectId: string) => Project;
  /** Refuses a folder that is not on this computer. */
  checkFolder: (folder: string) => void;
  /** Refuses a name or folder that cannot be used. */
  checkNew: (project: { name: string; folder: string }) => void;
  /** A project from a backup keeps its id. */
  add: (input: { id?: string; name: string; folder: string }) => Project;
  /** Refuses a name that another project has, also one in the archive. */
  checkName: (projectId: string | undefined, name: string) => void;
  rename: (projectId: string, name: string) => void;
  changeFolder: (projectId: string, folder: string) => void;
  /** Archived projects leave the lists and nothing runs in them. */
  setArchived: (projectId: string, isArchived: boolean) => void;
  isPinned: (projectId: string) => boolean;
  /** Pinning one too many lets go of the one that was pinned first. */
  pin: (projectId: string, isPinned: boolean) => void;
}

interface Dependencies {
  bus: EventBus;
  isFolder: (path: string) => boolean;
  isCurrent: () => boolean;
}

export function createProjectService({ bus, isFolder, isCurrent }: Dependencies): ProjectService {
  const state = new ProjectState();
  const { projects, pinned } = state;
  bus.follow(state);

  const get = (projectId: string) => {
    const project = projects.get(projectId);
    if (!project) throw new Refusal('not_found');
    return project;
  };

  const edits = createProjectEdits(bus, state, get);

  const pin = (projectId: string, isPinned: boolean) => {
    get(projectId);
    if (pinned.has(projectId) === isPinned) return;
    const [oldest] = pinned;
    const isFull = isPinned && pinned.size >= PINNED_LIMIT && oldest !== undefined;
    bus.record(...(isFull ? [createPin(oldest, false)] : []), createPin(projectId, isPinned));
  };

  const checkFolder = (folder: string) => {
    if (!isFolder(folder)) throw new Refusal('folder_missing');
  };

  const checkNew = ({ name, folder }: { name: string; folder: string }) => {
    edits.checkName(undefined, name);
    checkFolder(folder);
  };

  return {
    ...createProjectHomes({ bus, state, isCurrent }),
    ...edits,
    ...createProjectLists(state),
    get,
    checkFolder,
    checkNew,
    pin,
    add: ({ id: projectId = randomUUID(), name, folder }) => {
      checkNew({ name, folder });
      bus.record({ type: 'project.added', version: 1, projectId, payload: { name, folder } });
      if (pinned.size < PINNED_LIMIT) bus.record(createPin(projectId, true));
      return get(projectId);
    },
  };
}
