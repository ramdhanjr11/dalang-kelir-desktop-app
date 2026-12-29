import { z } from 'zod';
import { accountRequests } from './account';
import { importSchema, type BackupPreview } from './backup';
import { prioritySchema, taskStatusSchema, type Board, type Project } from './board';
import { actionKindSchema, permissionLevelSchema } from './permission';
import type { Chat, Draft } from './chat';
import type { Inbox } from './inbox';
import { FILES_PER_MESSAGE, messageFileSchema } from './message-file';
import type { ProjectSummary } from './project';
import { daySchema, type Report } from './report';
import { rulesSchema, type Rules } from './rules';
import { planSchema, type Schedule } from './schedule';
import { syncRequests, type Conflict, type SyncState } from './sync';
import { periodSchema, type ProjectUsage } from './usage';
import { newPasswordSchema, passwordSchema, type Vault } from './vault';
import type { RequestName } from './request-names';
import type { ChangedFile, FileChange, Work } from './work';

const projectRef = z.object({ projectId: z.string().min(1) });
const scheduleRef = projectRef.extend({ scheduleId: z.string().min(1) });
const reportRef = z.object({ day: daySchema });
const taskRef = projectRef.extend({ taskId: z.string().min(1) });

export const requestSchemas = {
  listProjects: z.undefined(),
  chooseFolder: z.undefined(),
  addProject: z.object({ name: z.string().trim().min(1).max(60), folder: z.string().min(1) }),
  pinProject: projectRef.extend({ isPinned: z.boolean() }),
  getBoard: projectRef,
  addTask: projectRef.extend({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(5_000),
    status: taskStatusSchema.extract(['issue', 'todo']),
    priority: prioritySchema,
  }),
  approveIssue: taskRef,
  setPriority: taskRef.extend({ priority: prioritySchema }),
  reorderTask: taskRef.extend({ direction: z.enum(['up', 'down']) }),
  /** The message is what the user answers to an agent that asked something. */
  startTask: taskRef.extend({ message: z.string().trim().max(5_000).optional() }),
  pauseTask: taskRef,
  handOverTask: taskRef.extend({ model: z.string().min(1).max(100) }),
  handOverChat: projectRef,
  stopAll: z.undefined(),
  /** The id makes sure that the answer belongs to the action that was shown. */
  decideAction: taskRef.extend({
    actionId: z.string().min(1),
    isApproved: z.boolean(),
    message: z.string().trim().max(5_000).optional(),
  }),
  setPermission: projectRef.extend({ action: actionKindSchema, level: permissionLevelSchema }),
  getSchedules: projectRef,
  addSchedule: projectRef.extend({ plan: planSchema }),
  removeSchedule: scheduleRef,
  approveSchedule: scheduleRef,
  skipSchedule: scheduleRef,
  getInbox: z.undefined(),
  getUsage: z.object({ period: periodSchema }),
  getReport: reportRef,
  addReportWork: projectRef.extend({ day: daySchema, text: z.string().trim().min(1).max(300) }),
  leaveOutOfReport: projectRef.extend({ day: daySchema, lineId: z.string().min(1) }),
  restoreReport: reportRef,
  copyText: z.object({ text: z.string().min(1).max(200_000) }),
  openLink: z.object({ url: z.url({ protocol: /^https?$/ }).max(2_000) }),
  exportBackup: z.object({ password: newPasswordSchema }),
  chooseBackup: z.undefined(),
  openBackup: z.object({ password: passwordSchema }),
  importBackup: importSchema,
  getVault: z.undefined(),
  createVault: z.object({ password: newPasswordSchema }),
  unlockVault: z.object({ password: passwordSchema }),
  lockVault: z.undefined(),
  /** Deletes every key and account. */
  startVaultOver: z.undefined(),
  ...accountRequests,
  ...syncRequests,
  getRules: projectRef,
  setRules: projectRef.extend({ rules: rulesSchema }),
  getChat: projectRef,
  sendMessage: projectRef.extend({
    text: z.string().trim().min(1).max(20_000),
    files: z.array(messageFileSchema).max(FILES_PER_MESSAGE),
  }),
  stopAnswer: projectRef,
  getWork: taskRef,
  listChanges: taskRef,
  readChange: taskRef.extend({ path: z.string().min(1) }),
  openTerminal: taskRef,
} satisfies Record<RequestName, z.ZodType>;

export type RequestInput<Name extends RequestName> = z.infer<(typeof requestSchemas)[Name]>;

export interface RulesReport {
  rules: Rules;
  spentTodayUsd: number;
}

interface Responses {
  /** In the order they were added. */
  listProjects: ProjectSummary[];
  /** Null when the user closes the folder window without choosing. */
  chooseFolder: string | null;
  addProject: Project;
  pinProject: null;
  getBoard: Board;
  addTask: null;
  approveIssue: null;
  setPriority: null;
  reorderTask: null;
  startTask: null;
  pauseTask: null;
  handOverTask: null;
  handOverChat: null;
  stopAll: null;
  decideAction: null;
  setPermission: null;
  getSchedules: Schedule[];
  addSchedule: null;
  removeSchedule: null;
  approveSchedule: null;
  skipSchedule: null;
  getInbox: Inbox;
  getUsage: ProjectUsage[];
  getReport: Report;
  addReportWork: null;
  leaveOutOfReport: null;
  restoreReport: null;
  copyText: null;
  openLink: null;
  /** The name of the file, or null when the user changes their mind. */
  exportBackup: string | null;
  chooseBackup: string | null;
  openBackup: BackupPreview;
  importBackup: null;
  getVault: Vault;
  createVault: null;
  unlockVault: null;
  lockVault: null;
  startVaultOver: null;
  connectAccount: null;
  replaceKey: null;
  disconnectAccount: null;
  allowAccount: null;
  removeAccess: null;
  setAccess: null;
  getSync: SyncState;
  checkSync: null;
  startSync: null;
  joinSync: null;
  signInAgain: null;
  cancelSignIn: null;
  enterNewKey: null;
  copyRecoveryKey: null;
  shareKeys: null;
  getConflicts: Conflict[];
  hideConflicts: null;
  removeComputer: null;
  leaveSync: null;
  getRules: RulesReport;
  setRules: null;
  getChat: Chat;
  sendMessage: null;
  stopAnswer: null;
  getWork: Work;
  listChanges: ChangedFile[];
  readChange: FileChange;
  openTerminal: null;
}
export type Response<Name extends RequestName> = Responses[Name];

/** Why something was refused. The UI has a text for each in every language. */
export type RefusalReason =
  | 'not_allowed'
  | 'waits_for_other'
  | 'not_found'
  | 'name_taken'
  | 'folder_missing'
  | 'limit_reached'
  | 'daily_limit'
  | 'no_repository'
  | 'no_terminal'
  | 'wrong_password'
  | 'vault_locked'
  | 'no_encryption'
  | 'account_name_taken'
  | 'other_account'
  | 'key_refused'
  | 'no_connection'
  | 'no_github_repository'
  | 'not_a_backup'
  | 'other_computer'
  | 'key_missing'
  | 'google_offline'
  | 'google_signed_out'
  | 'google_refused'
  | 'secret_refused'
  | 'sign_in_stopped'
  | 'sync_exists'
  | 'sync_missing'
  | 'bad_recovery_key'
  | 'other_recovery_key'
  | 'failed';

export type Result<Value> = { ok: true; value: Value } | { ok: false; reason: RefusalReason };

type Input<Name extends RequestName> =
  undefined extends RequestInput<Name> ? [] : [input: RequestInput<Name>];

export type DalangApi = {
  [Name in RequestName]: (...input: Input<Name>) => Promise<Result<Response<Name>>>;
} & {
  /** Calls the listener after any saved change. Returns a function that stops it. */
  onChange: (listener: () => void) => () => void;
  /** Calls the listener while Dalang writes. Returns a function that stops it. */
  onDraft: (listener: (draft: Draft) => void) => () => void;
};
