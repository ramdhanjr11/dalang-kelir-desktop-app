import type { NewEvent } from '../../../shared/events';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import type { ProjectState } from './project-state';
import type { ProjectService } from './projects.service';

const isSameName = (one: string, other: string) => one.toLowerCase() === other.toLowerCase();

export const createPin = (projectId: string, isPinned: boolean): NewEvent => ({
  type: 'project.pinned',
  version: 1,
  projectId,
  payload: { isPinned },
});

export function createProjectEdits(
  bus: EventBus,
  state: ProjectState,
  get: ProjectService['get'],
): Pick<ProjectService, 'checkName' | 'rename' | 'changeFolder' | 'setArchived'> {
  return {
    checkName: (projectId, name) => {
      const isTaken = [...state.projects.values()].some(
        (one) => one.id !== projectId && isSameName(one.name, name),
      );
      if (isTaken) throw new Refusal('name_taken');
    },
    rename: (projectId, name) => {
      if (get(projectId).name === name) return;
      bus.record({ type: 'project.renamed', version: 1, projectId, payload: { name } });
    },
    changeFolder: (projectId, folder) => {
      get(projectId);
      bus.record({ type: 'project.folder_changed', version: 1, projectId, payload: { folder } });
    },
    setArchived: (projectId, isArchived) => {
      get(projectId);
      if (state.archived.has(projectId) === isArchived) return;
      // A pinned place is for a project that is in use.
      if (state.pinned.has(projectId)) bus.record(createPin(projectId, false));
      bus.record({ type: 'project.archived', version: 1, projectId, payload: { isArchived } });
    },
  };
}

export function createProjectLists({
  projects,
  archived,
  pinned,
}: ProjectState): Pick<ProjectService, 'list' | 'listArchived' | 'listAll' | 'isPinned'> {
  const listAll = () => [...projects.values()];
  return {
    list: () => listAll().filter(({ id }) => !archived.has(id)),
    listArchived: () => listAll().filter(({ id }) => archived.has(id)),
    listAll,
    isPinned: (projectId) => pinned.has(projectId),
  };
}
