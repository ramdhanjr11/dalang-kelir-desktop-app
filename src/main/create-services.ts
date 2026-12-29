import { hostname } from 'node:os';
import {
  createWorkService,
  Dalang,
  Handover,
  Supervisor,
  WorkAdditions,
  type Additions,
  type AgentProvider,
  type Branches,
  type Changes,
  type Workspaces,
} from './modules/agents';
import { Backups } from './modules/backups';
import { createBoardService } from './modules/board';
import { createInboxService } from './modules/inbox';
import { Issues } from './modules/issues';
import { Moves, ProjectChanges } from './modules/moves';
import { createProjectService } from './modules/projects';
import { createReportsService, ReportWriter, createUsageService } from './modules/reports';
import { Budget, createRulesService, Spending } from './modules/rules';
import { Schedules } from './modules/schedules';
import { Sync, type Google, type OpenDrive } from './modules/sync';
import {
  AccountCopies,
  Accounts,
  Broker,
  createPermissionService,
  KeyStore,
  type Services,
} from './modules/vault';
import type { EventBus } from './platform/event-bus';
import type { KeyFile } from './platform/key-file';

/** What reaches outside the app, so tests can replace it. */
export interface Outside {
  bus: EventBus;
  provider: AgentProvider;
  workspaces: Workspaces;
  changes: Changes;
  additions: Additions;
  branches: Branches;
  isFolder: (path: string) => boolean;
  keyFile: KeyFile;
  services: Services;
  google: Google;
  openDrive: OpenDrive;
  /** The address where the project in this folder is, or undefined. */
  findRemote: (folder: string) => Promise<string | undefined>;
}

/** What decides where something may run and with which keys. */
function createAccess(outside: Outside) {
  const { bus, isFolder, services, findRemote } = outside;
  const keys = new KeyStore(outside.keyFile);
  const accounts = new Accounts({ bus, keys, services, findRemote });
  const sync = new Sync({ ...outside, keys, accounts, name: hostname() });
  const projects = createProjectService({ bus, isFolder, isCurrent: () => sync.isCurrent });
  const copies = new AccountCopies({ bus, keys, accounts });
  return { keys, accounts, copies, sync, projects };
}

const createMoves = (
  shared: ConstructorParameters<typeof Moves>[0] & ConstructorParameters<typeof ProjectChanges>[0],
) => ({ moves: new Moves(shared), projectChanges: new ProjectChanges(shared) });

function createReports(
  shared: Omit<ConstructorParameters<typeof ReportWriter>[0], 'readFacts'> &
    Parameters<typeof createUsageService>[0],
) {
  const reports = createReportsService(shared.bus, shared.projects);
  return {
    reports,
    reportWriter: new ReportWriter({ ...shared, readFacts: reports.readFacts }),
    usage: createUsageService(shared),
  };
}

/** Connects the business rules with each other. */
export function createServices(outside: Outside) {
  const { bus, provider, workspaces, changes, isFolder, services } = outside;
  const board = createBoardService(bus);
  const permissions = createPermissionService(bus);
  const access = createAccess(outside);
  const { accounts, sync, projects } = access;
  const rules = createRulesService(bus);
  const spending = new Spending(bus);
  const broker = new Broker({ bus, board, permissions, accounts });
  const budget = new Budget(rules, spending);
  const shared = { bus, board, projects, provider, rules, spending, budget };
  const work = createWorkService({ bus, board, projects, changes });
  const reports = createReports({ ...shared, projects });
  const handover = new Handover(bus, work);
  const online = { accounts, services };
  const supervisor = new Supervisor({ ...shared, ...online, broker, workspaces, handover });
  const dalang = new Dalang({ ...shared, supervisor });
  const schedules = new Schedules({ bus, board, projects, supervisor });
  const inbox = createInboxService({ bus, board, projects, schedules });
  const saved = { projects, rules, permissions, schedules, copies: access.copies };
  const backups = new Backups({ ...saved, isFolder, computer: hostname() });
  return {
    ...access,
    board,
    permissions,
    rules,
    spending,
    broker,
    supervisor,
    dalang,
    work,
    workAdditions: new WorkAdditions({ ...outside, board, projects }),
    ...reports,
    inbox,
    schedules,
    backups,
    issues: new Issues({ ...online, board, projects }),
    ...createMoves({ ...outside, projects, board, supervisor, dalang, accounts, sync }),
  };
}
