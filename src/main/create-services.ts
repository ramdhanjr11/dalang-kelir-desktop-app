import { hostname } from 'node:os';
import {
  createWorkService,
  Dalang,
  Handover,
  Supervisor,
  type AgentProvider,
  type Changes,
  type Workspaces,
} from './modules/agents';
import { Backups } from './modules/backups';
import { createBoardService } from './modules/board';
import { createInboxService } from './modules/inbox';
import { createProjectService } from './modules/projects';
import { createReportsService, createUsageService } from './modules/reports';
import { createRulesService, Spending } from './modules/rules';
import { Schedules } from './modules/schedules';
import { Sync, type Google, type OpenDrive } from './modules/sync';
import { Accounts, Broker, createPermissionService, KeyStore, type GitHub } from './modules/vault';
import type { EventBus } from './platform/event-bus';
import type { KeyFile } from './platform/key-file';

/** What reaches outside the app, so tests can replace it. */
export interface Outside {
  bus: EventBus;
  provider: AgentProvider;
  workspaces: Workspaces;
  changes: Changes;
  isFolder: (path: string) => boolean;
  keyFile: KeyFile;
  github: GitHub;
  google: Google;
  openDrive: OpenDrive;
  /** Names this computer in every event. */
  deviceId: string;
  /** The address where the project in this folder is, or undefined. */
  findRemote: (folder: string) => Promise<string | undefined>;
}

function createSync({ google, openDrive, deviceId }: Outside, keys: KeyStore): Sync {
  return new Sync({ keys, google, openDrive, computer: { id: deviceId, name: hostname() } });
}

/** Connects the business rules with each other. */
export function createServices(outside: Outside) {
  const { bus, provider, workspaces, changes, isFolder, github, findRemote } = outside;
  const board = createBoardService(bus);
  const projects = createProjectService({ bus, isFolder });
  const permissions = createPermissionService(bus);
  const keys = new KeyStore(outside.keyFile);
  const accounts = new Accounts({ bus, keys, github, findRemote });
  const rules = createRulesService(bus);
  const spending = new Spending(bus);
  const broker = new Broker({ bus, board, permissions, accounts });
  const shared = { bus, board, projects, provider, rules, spending };
  const work = createWorkService({ bus, board, projects, changes });
  const reports = createReportsService(bus, projects);
  const usage = createUsageService({ bus, projects, rules, spending });
  const handover = new Handover(bus, work);
  const supervisor = new Supervisor({ ...shared, broker, accounts, github, workspaces, handover });
  const schedules = new Schedules({ bus, board, supervisor });
  const inbox = createInboxService({ bus, board, projects, schedules });
  const saved = { projects, rules, permissions, schedules };
  const backups = new Backups({ ...saved, isFolder, computer: hostname() });
  return {
    keys,
    accounts,
    board,
    projects,
    permissions,
    rules,
    spending,
    broker,
    supervisor,
    dalang: new Dalang({ ...shared, supervisor }),
    work,
    reports,
    usage,
    inbox,
    schedules,
    backups,
    sync: createSync(outside, keys),
  };
}
