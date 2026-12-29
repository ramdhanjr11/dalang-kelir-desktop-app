import type { editRequests } from '../../shared/edit-requests';
import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

const done = () => null;

export function createEditHandlers({
  board,
  projects,
  projectChanges,
}: Dependencies): Pick<Handlers, keyof typeof editRequests> {
  return {
    editTask: ({ title, description, ...ref }) => {
      board.edit(ref, { title, description });
      return null;
    },
    removeTask: (ref) => {
      board.setRemoved(ref, true);
      return null;
    },
    restoreTask: (ref) => {
      board.setRemoved(ref, false);
      return null;
    },
    changeProject: ({ projectId: id, ...change }) =>
      projectChanges.save({ id, ...change }).then(done),
    archiveProject: ({ projectId }) => projectChanges.archive(projectId).then(done),
    bringBackProject: ({ projectId }) => {
      projects.setArchived(projectId, false);
      return null;
    },
    listArchived: () => projects.listArchived(),
  };
}
