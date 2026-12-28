import { resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import {
  createWorkService,
  type Changes,
  Dalang,
  Supervisor,
  type Workspaces,
} from '../modules/agents';
import { createBoardService, type NewTask } from '../modules/board';
import { createProjectService } from '../modules/projects';
import { Broker, createPermissionService } from '../modules/vault';
import { openDatabase } from '../platform/database';
import { migrations } from '../platform/migrations';
import { createMemoryBus } from './create-memory-bus';
import { FakeAgentProvider } from './fake-agent-provider';

function createPretendWorkspaces() {
  const saved: string[] = [];
  const workspaces: Workspaces = {
    prepare: (_folder, taskId) => Promise.resolve(resolve('/work', taskId)),
    save: (folder) => {
      saved.push(folder);
      return Promise.resolve();
    },
  };
  return { workspaces, saved };
}

const noChanges: Changes = {
  list: () => Promise.resolve([]),
  read: () => Promise.resolve({ lines: [], isCut: false }),
};

/** The app without a window, with pretend agents and pretend folders. */
export function createAgentSetup(database: DatabaseSync = openDatabase(':memory:', migrations)) {
  const bus = createMemoryBus(database);
  const board = createBoardService(bus);
  const projects = createProjectService({ bus, isFolder: () => true });
  const provider = new FakeAgentProvider();
  const { workspaces, saved } = createPretendWorkspaces();
  const permissions = createPermissionService(bus);
  const broker = new Broker({ bus, board, permissions });
  const supervisor = new Supervisor({ bus, board, broker, projects, provider, workspaces });
  const [first] = projects.list();
  const { id: projectId } = first ?? projects.add({ name: 'Store', folder: resolve('/store') });
  const addTask = (title: string, change: Partial<NewTask> = {}) => ({
    projectId,
    taskId: board.add(projectId, {
      title,
      description: '',
      status: 'todo',
      priority: 'medium',
      source: { kind: 'local', by: 'you' },
      ...change,
    }),
  });
  return {
    database,
    bus,
    board,
    permissions,
    broker,
    provider,
    saved,
    supervisor,
    dalang: new Dalang({ bus, board, projects, provider, supervisor }),
    work: createWorkService({ bus, board, projects, changes: noChanges }),
    projectId,
    addTask,
  };
}
