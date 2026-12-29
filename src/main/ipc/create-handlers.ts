import { addProject } from '../modules/projects';
import type { AppResponses } from '../../shared/app-requests';
import type { Elsewhere, Task, TaskStatus } from '../../shared/board';
import type { ActiveTask } from '../../shared/project';
import type { Handlers } from './answer-request';
import { createBackupHandlers } from './create-backup-handlers';
import { createEditHandlers } from './create-edit-handlers';
import { createMoveHandlers } from './create-move-handlers';
import { createTaskHandlers } from './create-task-handlers';
import { createSyncHandlers } from './create-sync-handlers';
import { createVaultHandlers } from './create-vault-handlers';
import { createPlanningHandlers } from './create-planning-handlers';
import { createWorkHandlers } from './create-work-handlers';
import type { Dependencies } from './dependencies';
import { Refusal } from '../refusal';

function createAgentHandlers({
  supervisor,
  dalang,
  schedules,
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
      // Schedules and Dalang first, so they cannot start new agents.
      schedules.hold();
      await dalang.stopAll();
      await supervisor.stopAll();
      return null;
    },
  };
}

function createChatHandlers({
  dalang,
  openLink,
}: Dependencies): Pick<
  Handlers,
  'getChat' | 'sendMessage' | 'stopAnswer' | 'handOverChat' | 'openLink'
> {
  return {
    getChat: ({ projectId, limit }) => dalang.read(projectId, limit),
    sendMessage: ({ projectId, text, files }) => {
      dalang.say(projectId, text, files);
      return null;
    },
    stopAnswer: ({ projectId }) => {
      dalang.interrupt(projectId);
      return null;
    },
    handOverChat: async ({ projectId }) => {
      await dalang.handOver(projectId);
      return null;
    },
    openLink: async ({ url }) => {
      await openLink(url);
      return null;
    },
  };
}

function createChatTerminalHandlers({
  dalang,
}: Dependencies): Pick<Handlers, 'openChatTerminal' | 'closeChatTerminal'> {
  return {
    openChatTerminal: async ({ projectId }) => {
      await dalang.openTerminal(projectId);
      return null;
    },
    closeChatTerminal: async ({ projectId }) => {
      await dalang.closeTerminal(projectId);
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
      projects.checkHere(projectId);
      broker.decide({ projectId, taskId }, answer);
      return null;
    },
    setPermission: ({ projectId, action, level }) => {
      permissions.set(projects.get(projectId).id, action, level);
      return null;
    },
  };
}

function findActive(tasks: Task[]): ActiveTask[] {
  return tasks.flatMap(({ id, title, steps, agent, status }) => {
    const needsYou = status === 'needs_you';
    if (!agent || !(needsYou || status === 'running')) return [];
    return [{ id, title, agent, needsYou, ...(steps && { steps }) }];
  });
}

/** Where a project is, if its agents do not run on this computer. */
function findOther(
  { projects, sync }: Pick<Dependencies, 'projects' | 'sync'>,
  projectId: string,
): { elsewhere?: Elsewhere } {
  const { isHere, computerId, isReleased } = projects.findHome(projectId);
  if (isHere) return {};
  return { elsewhere: { computer: sync.notes.findName(computerId) ?? '?', isReleased } };
}

function createProjectHandlers({
  projects,
  board,
  dalang,
  schedules,
  sync,
  repositories,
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
          ...findOther({ projects, sync }, project.id),
          isPinned: projects.isPinned(project.id),
          needsYou: count('needs_you') + schedules.countWaiting(project.id),
          running: count('running'),
          left: count('issue', 'todo'),
          isDalangThinking: dalang.isThinking(project.id),
          activeTasks: findActive(tasks),
        };
      }),
    chooseFolder,
    addProject: (input) => addProject({ projects, repositories }, input),
    pinProject: ({ projectId, isPinned }) => {
      projects.pin(projectId, isPinned);
      return null;
    },
  };
}

/** What is about the app itself and not about a project. */
function createAppHandlers(dependencies: Dependencies): Pick<Handlers, keyof AppResponses> {
  return {
    closeApp: (choice) => {
      dependencies.closeApp(choice);
      return null;
    },
    setNotices: (settings) => {
      dependencies.setNotices(settings);
      return null;
    },
    countUnreadable: () => dependencies.bus.countUnreadable(),
    signInToClaude: async () => {
      const { provider } = dependencies;
      await provider.openSignIn();
      if (!(await provider.isSignedIn())) throw new Refusal('sign_in_stopped');
      return null;
    },
  };
}

export function createHandlers(dependencies: Dependencies): Handlers {
  const { projects, board, dalang, permissions, rules, schedules } = dependencies;
  return {
    ...createAgentHandlers(dependencies),
    ...createChatHandlers(dependencies),
    ...createChatTerminalHandlers(dependencies),
    ...createPermissionHandlers(dependencies),
    ...createWorkHandlers(dependencies),
    ...createProjectHandlers(dependencies),
    ...createTaskHandlers(dependencies),
    ...createPlanningHandlers(dependencies),
    ...createBackupHandlers(dependencies),
    ...createVaultHandlers(dependencies),
    ...createSyncHandlers(dependencies),
    ...createMoveHandlers(dependencies),
    ...createEditHandlers(dependencies),
    ...createAppHandlers(dependencies),
    getFinished: ({ projectId }) => board.readFinished(projectId),
    getBoard: ({ projectId }) => ({
      project: projects.get(projectId),
      ...findOther(dependencies, projectId),
      agentLimit: rules.read(projectId).agentLimit,
      permissions: permissions.read(projectId),
      isDalangThinking: dalang.isThinking(projectId),
      waitingSchedules: schedules.countWaiting(projectId),
      ...board.read(projectId),
    }),
  };
}
