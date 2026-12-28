import { AGENT_LIMIT, type Supervisor } from '../modules/agents';
import type { BoardService } from '../modules/board';
import type { Broker, PermissionService } from '../modules/vault';
import type { ProjectService } from '../modules/projects';
import type { Handlers } from './answer-request';

interface Dependencies {
  projects: ProjectService;
  board: BoardService;
  supervisor: Supervisor;
  broker: Broker;
  permissions: PermissionService;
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

function createPermissionHandlers({
  projects,
  broker,
  permissions,
}: Dependencies): Pick<Handlers, 'decideAction' | 'setPermission'> {
  return {
    decideAction: ({ projectId, taskId, ...answer }) => {
      broker.decide({ projectId, taskId }, answer);
      return null;
    },
    setPermission: ({ projectId, action, level }) => {
      permissions.set(projects.get(projectId).id, action, level);
      return null;
    },
  };
}

export function createHandlers(dependencies: Dependencies): Handlers {
  const { projects, board, supervisor, permissions, chooseFolder } = dependencies;
  return {
    ...createAgentHandlers(supervisor),
    ...createPermissionHandlers(dependencies),
    listProjects: () => projects.list(),
    chooseFolder,
    addProject: (input) => projects.add(input),
    getBoard: ({ projectId }) => ({
      project: projects.get(projectId),
      agentLimit: AGENT_LIMIT,
      permissions: permissions.read(projectId),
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
