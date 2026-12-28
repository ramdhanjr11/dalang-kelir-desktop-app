import { AGENT_LIMIT, type Supervisor } from '../modules/agents';
import type { BoardService } from '../modules/board';
import type { ProjectService } from '../modules/projects';
import type { Handlers } from './answer-request';

interface Dependencies {
  projects: ProjectService;
  board: BoardService;
  supervisor: Supervisor;
  chooseFolder: () => Promise<string | null>;
}

function createAgentHandlers(
  supervisor: Supervisor,
): Pick<Handlers, 'startTask' | 'pauseTask' | 'stopAll'> {
  return {
    startTask: async ({ message, ...ref }) => {
      await supervisor.start(ref, message);
      return null;
    },
    pauseTask: async (ref) => {
      await supervisor.pause(ref);
      return null;
    },
    stopAll: async () => {
      await supervisor.stopAll();
      return null;
    },
  };
}

export function createHandlers(dependencies: Dependencies): Handlers {
  const { projects, board, supervisor, chooseFolder } = dependencies;
  return {
    ...createAgentHandlers(supervisor),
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
