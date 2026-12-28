import type { Dalang, Supervisor, WorkService } from '../modules/agents';
import type { BoardService } from '../modules/board';
import type { Broker, PermissionService } from '../modules/vault';
import type { ProjectService } from '../modules/projects';
import type { ReportsService } from '../modules/reports';
import type { Schedules } from '../modules/schedules';
import type { RulesService, Spending } from '../modules/rules';

export interface Dependencies {
  projects: ProjectService;
  board: BoardService;
  supervisor: Supervisor;
  dalang: Dalang;
  work: WorkService;
  broker: Broker;
  permissions: PermissionService;
  rules: RulesService;
  spending: Spending;
  reports: ReportsService;
  schedules: Schedules;
  chooseFolder: () => Promise<string | null>;
  copyText: (text: string) => Promise<void>;
}
