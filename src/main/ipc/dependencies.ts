import type { AgentProvider, Dalang, Supervisor, WorkService } from '../modules/agents';
import type { Backups } from '../modules/backups';
import type { BackupFiles } from '../platform/backup-files';
import type { BoardService } from '../modules/board';
import type { Accounts, Broker, KeyStore, PermissionService, Services } from '../modules/vault';
import type { InboxService } from '../modules/inbox';
import type { Issues } from '../modules/issues';
import type { Moves } from '../modules/moves';
import type { ProjectService } from '../modules/projects';
import type { ReportsService, UsageService } from '../modules/reports';
import type { Schedules } from '../modules/schedules';
import type { Repositories } from '../platform/repository';
import type { EventBus } from '../platform/event-bus';
import type { Sync } from '../modules/sync';
import type { RulesService, Spending } from '../modules/rules';

export interface Dependencies {
  projects: ProjectService;
  repositories: Repositories;
  board: BoardService;
  supervisor: Supervisor;
  dalang: Dalang;
  provider: AgentProvider;
  work: WorkService;
  broker: Broker;
  keys: KeyStore;
  accounts: Accounts;
  permissions: PermissionService;
  rules: RulesService;
  spending: Spending;
  reports: ReportsService;
  usage: UsageService;
  inbox: InboxService;
  schedules: Schedules;
  backups: Backups;
  sync: Sync;
  moves: Moves;
  issues: Issues;
  bus: EventBus;
  backupFiles: BackupFiles;
  chooseFolder: () => Promise<string | null>;
  chooseKeyFile: () => Promise<string | null>;
  services: Services;
  copyText: (text: string) => Promise<void>;
  openTerminal: (folder: string) => Promise<void>;
  /** Opens the address in the normal browser. */
  openLink: (url: string) => Promise<void>;
}
