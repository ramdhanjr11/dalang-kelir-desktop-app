import type { CloseChoice } from '../../shared/closing';
import type { NoticeSettings } from '../../shared/notice';
import type {
  AgentProvider,
  Dalang,
  Supervisor,
  WorkAdditions,
  WorkService,
} from '../modules/agents';
import type { KeepAwake } from '../modules/awake';
import type { Backups } from '../modules/backups';
import type { BackupFiles } from '../platform/backup-files';
import type { BoardService } from '../modules/board';
import type { Accounts, Broker, KeyStore, PermissionService, Services } from '../modules/vault';
import type { InboxService } from '../modules/inbox';
import type { Issues } from '../modules/issues';
import type { Moves, ProjectChanges } from '../modules/moves';
import type { ProjectService } from '../modules/projects';
import type { ReportsService, ReportWriter, UsageService } from '../modules/reports';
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
  workAdditions: WorkAdditions;
  broker: Broker;
  keys: KeyStore;
  accounts: Accounts;
  permissions: PermissionService;
  rules: RulesService;
  spending: Spending;
  reports: ReportsService;
  reportWriter: ReportWriter;
  usage: UsageService;
  inbox: InboxService;
  schedules: Schedules;
  backups: Backups;
  sync: Sync;
  moves: Moves;
  projectChanges: ProjectChanges;
  issues: Issues;
  bus: EventBus;
  backupFiles: BackupFiles;
  chooseFolder: () => Promise<string | null>;
  chooseKeyFile: () => Promise<string | null>;
  services: Services;
  copyText: (text: string) => Promise<void>;
  openTerminal: (folder: string) => Promise<void>;
  keepAwake: KeepAwake;
  setNotices: (settings: NoticeSettings) => void;
  closeApp: (choice: CloseChoice) => void;
  /** Opens the address in the normal browser. */
  openLink: (url: string) => Promise<void>;
}
