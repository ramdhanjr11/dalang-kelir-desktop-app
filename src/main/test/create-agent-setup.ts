import type { DatabaseSync } from 'node:sqlite';
import { Supervisor } from '../modules/agents';
import { createBoardService, type NewTask } from '../modules/board';
import { createProjectService } from '../modules/projects';
import { openDatabase } from '../platform/database';
import { migrations } from '../platform/migrations';
import { createMemoryBus } from './create-memory-bus';
import { FakeAgentProvider } from './fake-agent-provider';

/** The app without a window, with pretend agents and pretend folders. */
export function createAgentSetup(database: DatabaseSync = openDatabase(':memory:', migrations)) {
  const bus = createMemoryBus(database);
  const board = createBoardService(bus);
  const projects = createProjectService({ bus, isFolder: () => true });
  const provider = new FakeAgentProvider();
  const saved: string[] = [];
  const workspaces = {
    prepare: (_folder: string, taskId: string) => Promise.resolve(`C:/work/${taskId}`),
    save: (folder: string) => {
      saved.push(folder);
      return Promise.resolve();
    },
  };
  const supervisor = new Supervisor({ bus, board, projects, provider, workspaces });
  const [first] = projects.list();
  const { id: projectId } = first ?? projects.add({ name: 'Store', folder: 'C:/store' });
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
  return { database, bus, board, projects, provider, workspaces, saved, supervisor, addTask };
}
