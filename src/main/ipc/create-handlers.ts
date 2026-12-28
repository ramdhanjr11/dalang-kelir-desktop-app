import type { TaskStatus } from '../../shared/board';
import type { Dalang, Supervisor, WorkService } from '../modules/agents';
import type { BoardService } from '../modules/board';
import type { Broker, PermissionService } from '../modules/vault';
import type { ProjectService } from '../modules/projects';
import type { ReportsService } from '../modules/reports';
import type { RulesService, Spending } from '../modules/rules';
import type { Handlers } from './answer-request';

interface Dependencies {
  projects: ProjectService;
  board: BoardService;
  supervisor: Supervisor;
  dalang: Dalang;
  work: WorkService;
  broker: Broker;
  permissions: PermissionService;
  rules: RulesService;
  spending: Spending;
  reports: ReportsService;
  chooseFolder: () => Promise<string | null>;
  copyText: (text: string) => Promise<void>;
}

function createAgentHandlers({
  supervisor,
  dalang,
}: Dependencies): Pick<Handlers, 'startTask' | 'pauseTask' | 'handOverTask' | 'stopAll'> {
  return {
    startTask: async ({ message, ...ref }) => {
      await supervisor.start(ref, message);
      return null;
    },
    pauseTask: async (ref) => {
      await supervisor.pause(ref);
      return null;
    },
    handOverTask: async ({ model, ...ref }) => {
      await supervisor.handOver(ref, model);
      return null;
    },
    stopAll: async () => {
      // Dalang first, so it cannot start new agents.
      await dalang.stopAll();
      await supervisor.stopAll();
      return null;
    },
  };
}

function createChatHandlers({
  dalang,
}: Dependencies): Pick<Handlers, 'getChat' | 'sendMessage' | 'handOverChat'> {
  return {
    getChat: ({ projectId }) => dalang.read(projectId),
    sendMessage: ({ projectId, text }) => {
      dalang.say(projectId, text);
      return null;
    },
    handOverChat: async ({ projectId }) => {
      await dalang.handOver(projectId);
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

function createProjectHandlers({
  projects,
  board,
  dalang,
  chooseFolder,
}: Dependencies): Pick<Handlers, 'listProjects' | 'chooseFolder' | 'addProject' | 'pinProject'> {
  return {
    listProjects: () =>
      projects.list().map((project) => {
        const { tasks } = board.read(project.id);
        const count = (...statuses: TaskStatus[]) =>
          tasks.filter(({ status }) => statuses.includes(status)).length;
        return {
          ...project,
          isPinned: projects.isPinned(project.id),
          needsYou: count('needs_you'),
          running: count('running'),
          left: count('issue', 'todo'),
          isDalangThinking: dalang.read(project.id).isThinking,
        };
      }),
    chooseFolder,
    addProject: (input) => projects.add(input),
    pinProject: ({ projectId, isPinned }) => {
      projects.pin(projectId, isPinned);
      return null;
    },
  };
}

function createWorkHandlers({
  work,
}: Dependencies): Pick<Handlers, 'getWork' | 'listChanges' | 'readChange'> {
  return {
    getWork: (ref) => work.read(ref),
    listChanges: (ref) => work.listChanges(ref),
    readChange: ({ path, ...ref }) => work.readChange(ref, path),
  };
}

function createReportHandlers({
  reports,
  copyText,
}: Dependencies): Pick<
  Handlers,
  'getReport' | 'addReportWork' | 'leaveOutOfReport' | 'restoreReport' | 'copyText'
> {
  return {
    getReport: ({ day }) => reports.read(day),
    addReportWork: (work) => {
      reports.addWork(work);
      return null;
    },
    leaveOutOfReport: (line) => {
      reports.leaveOut(line);
      return null;
    },
    restoreReport: ({ day }) => {
      reports.restore(day);
      return null;
    },
    copyText: async ({ text }) => {
      await copyText(text);
      return null;
    },
  };
}

function createRulesHandlers({
  projects,
  rules,
  spending,
}: Dependencies): Pick<Handlers, 'getRules' | 'setRules'> {
  return {
    getRules: ({ projectId }) => ({
      rules: rules.read(projectId),
      spentTodayUsd: spending.read(projectId),
    }),
    setRules: ({ projectId, ...input }) => {
      rules.set(projects.get(projectId).id, input.rules);
      return null;
    },
  };
}

export function createHandlers(dependencies: Dependencies): Handlers {
  const { projects, board, dalang, permissions, rules } = dependencies;
  return {
    ...createAgentHandlers(dependencies),
    ...createChatHandlers(dependencies),
    ...createPermissionHandlers(dependencies),
    ...createWorkHandlers(dependencies),
    ...createProjectHandlers(dependencies),
    ...createRulesHandlers(dependencies),
    ...createReportHandlers(dependencies),
    getBoard: ({ projectId }) => ({
      project: projects.get(projectId),
      agentLimit: rules.read(projectId).agentLimit,
      permissions: permissions.read(projectId),
      isDalangThinking: dalang.read(projectId).isThinking,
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
