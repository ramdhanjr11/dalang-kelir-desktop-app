import type { ChangedFile, FileChange, Work } from '../../../../shared/work';
import type { EventBus } from '../../../platform/event-bus';
import type { BoardService, TaskRef } from '../../board';
import type { ProjectService } from '../../projects';
import type { Changes } from '../git/changes.adapter';
import { WorkHistory } from './work-history';
import { branchOf } from '../git/workspaces.adapter';

interface WorkDependencies {
  bus: EventBus;
  board: BoardService;
  projects: ProjectService;
  changes: Changes;
}

export interface WorkService {
  read: (ref: TaskRef) => Work;
  listChanges: (ref: TaskRef) => Promise<ChangedFile[]>;
  readChange: (ref: TaskRef, path: string) => Promise<FileChange>;
}

/** Shows what one agent is doing. It changes nothing. */
export function createWorkService(dependencies: WorkDependencies): WorkService {
  const { bus, board, projects, changes } = dependencies;
  const history = new WorkHistory();
  bus.follow(history);

  /** The task must exist in this project, so an id can never point to another folder. */
  const folderOf = (ref: TaskRef) => {
    board.get(ref);
    projects.checkHere(ref.projectId);
    return projects.get(ref.projectId).folder;
  };
  return {
    read: (ref) => ({
      ...history.read(ref.taskId),
      task: board.get(ref),
      projectName: projects.get(ref.projectId).name,
      branch: branchOf(ref.taskId),
    }),
    listChanges: async (ref) => changes.list(folderOf(ref), ref.taskId),
    readChange: async (ref, path) => changes.read(folderOf(ref), ref.taskId, path),
  };
}
