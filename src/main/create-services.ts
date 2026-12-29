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
import { Broker, createPermissionService, KeyStore } from './modules/vault';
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
}

/** Connects the business rules with each other. */
export function createServices(outside: Outside) {
  const { bus, provider, workspaces, changes, isFolder } = outside;
  const board = createBoardService(bus);
  const projects = createProjectService({ bus, isFolder });
  const permissions = createPermissionService(bus);
  const rules = createRulesService(bus);
  const spending = new Spending(bus);
  const broker = new Broker({ bus, board, permissions });
  const shared = { bus, board, projects, provider, rules, spending };
  const work = createWorkService({ bus, board, projects, changes });
  const reports = createReportsService(bus, projects);
  const usage = createUsageService({ bus, projects, rules, spending });
  const handover = new Handover(bus, work);
  const supervisor = new Supervisor({ ...shared, broker, workspaces, handover });
  const schedules = new Schedules({ bus, board, supervisor });
  const inbox = createInboxService({ bus, board, projects, schedules });
  const dalang = new Dalang({ ...shared, supervisor });
  const computer = hostname();
  const backups = new Backups({ projects, rules, permissions, schedules, isFolder, computer });
  return {
    keys: new KeyStore(outside.keyFile),
    board,
    projects,
    permissions,
    rules,
    spending,
    broker,
    supervisor,
    dalang,
    work,
    reports,
    usage,
    inbox,
    schedules,
    backups,
  };
}
