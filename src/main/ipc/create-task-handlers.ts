import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

export function createTaskHandlers({
  projects,
  board,
  issues,
}: Dependencies): Pick<
  Handlers,
  'addTask' | 'approveIssue' | 'importIssues' | 'setPriority' | 'reorderTask'
> {
  return {
    addTask: ({ projectId, ...task }) => {
      projects.get(projectId);
      board.add(projectId, { ...task, source: { kind: 'local', by: 'you' } });
      return null;
    },
    approveIssue: (ref) => {
      board.move(ref, 'todo');
      return null;
    },
    importIssues: async ({ projectId }) => ({ added: await issues.import(projectId) }),
    setPriority: ({ priority, ...ref }) => {
      board.setPriority(ref, priority);
      return null;
    },
    reorderTask: ({ direction, ...ref }) => {
      board.reorder(ref, direction);
      return null;
    },
  };
}
