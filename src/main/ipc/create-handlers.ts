import type { BoardService } from '../modules/board';
import type { ProjectService } from '../modules/projects';
import type { Handlers } from './answer-request';

// Becomes a rule per project in issue #16.
const AGENT_LIMIT = 3;

interface Dependencies {
  projects: ProjectService;
  board: BoardService;
  chooseFolder: () => Promise<string | null>;
}

export function createHandlers({ projects, board, chooseFolder }: Dependencies): Handlers {
  return {
    listProjects: () => projects.list(),
    chooseFolder,
    addProject: (input) => projects.add(input),
    getBoard: ({ projectId }) => ({
      project: projects.get(projectId),
      agentLimit: AGENT_LIMIT,
      ...board.read(projectId),
    }),
    addTask: ({ projectId, ...task }) => {
      projects.get(projectId);
      board.add(projectId, { ...task, source: { kind: 'local', by: 'you' } });
      return null;
    },
    approveIssue: (ref) => {
      board.move(ref, 'todo');
      return null;
    },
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
