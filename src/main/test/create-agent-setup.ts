import { resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { vi } from 'vitest';
import { createServices } from '../create-services';
import type { Changes, Workspaces } from '../modules/agents';
import type { NewTask } from '../modules/board';
import { openDatabase } from '../platform/database';
import { migrations } from '../platform/migrations';
import { createMemoryKeyFile } from './create-memory-key-file';
import { createMemoryBus } from './create-memory-bus';
import { createPretendGitHub } from './create-pretend-github';
import { createMemoryFiles, createPretendGoogle } from './create-pretend-google';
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

const createPretendChanges = () => ({
  list: vi.fn<Changes['list']>(() => Promise.resolve([])),
  read: vi.fn<Changes['read']>(() => Promise.resolve({ lines: [], isCut: false })),
});

/** The app without a window, with pretend agents and pretend folders. */
export function createAgentSetup(database: DatabaseSync = openDatabase(':memory:', migrations)) {
  const bus = createMemoryBus(database);
  const provider = new FakeAgentProvider();
  const { workspaces, saved } = createPretendWorkspaces();
  const changes = createPretendChanges();
  const github = createPretendGitHub();
  const { files } = createMemoryFiles();
  const services = createServices({
    bus,
    provider,
    workspaces,
    changes,
    isFolder: () => true,
    keyFile: createMemoryKeyFile(),
    github,
    google: createPretendGoogle(),
    openDrive: () => files,
    deviceId: 'this-computer',
    findRemote: () => Promise.resolve('https://github.com/me/store.git'),
  });
  const { board, projects } = services;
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
  return { ...services, database, bus, provider, github, changes, saved, projectId, addTask };
}
