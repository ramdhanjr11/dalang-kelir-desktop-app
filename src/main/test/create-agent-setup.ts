import { resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { vi } from 'vitest';
import { createServices } from '../create-services';
import type { Additions, Branches, Changes, Workspaces } from '../modules/agents';
import type { NewTask } from '../modules/board';
import type { CloudFiles } from '../modules/sync';
import { openDatabase } from '../platform/database';
import { migrations } from '../platform/migrations';
import { createMemoryKeyFile } from './create-memory-key-file';
import { createMemoryBus } from './create-memory-bus';
import { createPretendServices } from './create-pretend-services';
import { createMemoryFiles, createPretendGoogle } from './create-pretend-google';
import { FakeAgentProvider } from './fake-agent-provider';

function createPretendWorkspaces() {
  const saved: string[] = [];
  const workspaces: Workspaces = {
    prepare: (_folder, taskId) => Promise.resolve(resolve('/work', taskId)),
    follow: () => Promise.resolve(),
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

const createPretendAdditions = () => ({
  check: vi.fn<Additions['check']>(() =>
    Promise.resolve({ status: 'ready', commit: 'abc', target: 'main' }),
  ),
  add: vi.fn<Additions['add']>(() => Promise.resolve({ target: 'main', isCopyKept: false })),
});

const createPretendBranches = () => ({
  listUnsent: vi.fn<Branches['listUnsent']>(() => Promise.resolve([])),
  hasOwnWork: vi.fn<Branches['hasOwnWork']>(() => Promise.resolve(false)),
  send: vi.fn<Branches['send']>(() => Promise.resolve([])),
  fetch: vi.fn<Branches['fetch']>(() => Promise.resolve()),
});

const createPretendRemote = () =>
  vi.fn<(folder: string) => Promise<string | undefined>>(() =>
    Promise.resolve('https://github.com/me/store.git'),
  );

interface SetupOptions {
  /** Computers with the same files can be connected to each other. */
  files?: CloudFiles;
  hasProject?: boolean;
  keyFile?: ReturnType<typeof createMemoryKeyFile>;
}

function findProject({ projects }: ReturnType<typeof createServices>, hasProject: boolean) {
  const [first] = projects.list();
  if (first || !hasProject) return first?.id ?? '';
  return projects.add({ name: 'Store', folder: resolve('/store') }).id;
}

/** The app without a window, with pretend agents and pretend folders. */
export function createAgentSetup(
  database: DatabaseSync = openDatabase(':memory:', migrations),
  options: SetupOptions = {},
) {
  const { files = createMemoryFiles().files, hasProject = true } = options;
  const { keyFile = createMemoryKeyFile() } = options;
  const bus = createMemoryBus(database);
  const provider = new FakeAgentProvider();
  const { workspaces, saved } = createPretendWorkspaces();
  const pretend = {
    provider,
    keyFile,
    changes: createPretendChanges(),
    additions: createPretendAdditions(),
    branches: createPretendBranches(),
    services: createPretendServices(),
    findRemote: createPretendRemote(),
    google: createPretendGoogle(),
  };
  const services = createServices({
    ...pretend,
    bus,
    workspaces,
    isFolder: () => true,
    openDrive: () => files,
  });
  const projectId = findProject(services, hasProject);
  const addTask = (title: string, change: Partial<NewTask> = {}) => ({
    projectId,
    taskId: services.board.add(projectId, {
      title,
      description: '',
      status: 'todo',
      priority: 'medium',
      source: { kind: 'local', by: 'you' },
      ...change,
    }),
  });
  return { ...services, ...pretend, ...pretend.services, database, bus, saved, projectId, addTask };
}
