import { z } from 'zod';
import { accountRequests } from './account';
import { additionRequests, type AdditionResponses } from './addition';
import { appRequests, type AppResponses } from './app-requests';
import { importSchema, type BackupPreview } from './backup';
import {
  prioritySchema,
  taskStatusSchema,
  type Board,
  type FinishedTask,
  type Project,
} from './board';
import { actionKindSchema, permissionLevelSchema } from './permission';
import type { Chat, Draft } from './chat';
import type { Inbox } from './inbox';
import { editRequests, taskWordsSchema, type EditResponses } from './edit-requests';
import { FILES_PER_MESSAGE, messageFileSchema } from './message-file';
import { newProjectSchema, type ProjectSummary } from './project';
import type { Report } from './report';
import { reportRequests, type WriteResult } from './report-text';
import { rulesSchema, type Rules } from './rules';
import { planSchema, type Schedule } from './schedule';
import type { NoticeTarget } from './notice';
import type { RefusalReason } from './refusal-reason';
import { moveRequests, type ReleaseCheck, type TakeCheck } from './move';
import { syncRequests, type Conflict, type SyncState } from './sync';
import { terminalRequests, type TerminalOutput, type TerminalResponses } from './terminal';
import { periodSchema, type ProjectUsage } from './usage';
import { newPasswordSchema, passwordSchema, type Vault } from './vault';
import type { RequestName } from './request-names';
import type { ChangedFile, FileChange, Work } from './work';

const projectRef = z.object({ projectId: z.string().min(1) });
const scheduleRef = projectRef.extend({ scheduleId: z.string().min(1) });
const taskRef = projectRef.extend({ taskId: z.string().min(1) });

export const requestSchemas = {
  listProjects: z.undefined(),
  chooseFolder: z.undefined(),
  addProject: newProjectSchema,
  pinProject: projectRef.extend({ isPinned: z.boolean() }),
  getBoard: projectRef,
  getFinished: projectRef,
  addTask: projectRef.extend({
    ...taskWordsSchema.shape,
    status: taskStatusSchema.extract(['issue', 'todo']),
    priority: prioritySchema,
  }),
  approveIssue: taskRef,
  importIssues: projectRef,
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
  ...reportRequests,
  copyText: z.object({ text: z.string().min(1).max(200_000) }),
  openLink: z.object({ url: z.url({ protocol: /^https?$/ }).max(2_000) }),
  exportBackup: z.object({ password: newPasswordSchema, hasKeys: z.boolean() }),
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
  ...moveRequests,
  ...editRequests,
  ...additionRequests,
  getRules: projectRef,
  setRules: projectRef.extend({ rules: rulesSchema }),
  getChat: projectRef.extend({ limit: z.number().int().min(1) }),
  sendMessage: projectRef.extend({
    text: z.string().trim().min(1).max(20_000),
    files: z.array(messageFileSchema).max(FILES_PER_MESSAGE),
  }),
  stopAnswer: projectRef,
  ...terminalRequests,
  getWork: taskRef,
  listChanges: taskRef,
  readChange: taskRef.extend({ path: z.string().min(1) }),
  openTerminal: taskRef,
  ...appRequests,
} satisfies Record<RequestName, z.ZodType>;

export type RequestInput<Name extends RequestName> = z.infer<(typeof requestSchemas)[Name]>;

export interface RulesReport {
  rules: Rules;
  spentTodayUsd: number;
}

interface Responses extends EditResponses, AdditionResponses, AppResponses, TerminalResponses {
  /** In the order they were added. */
  listProjects: ProjectSummary[];
  /** Null when the user closes the folder window without choosing. */
  chooseFolder: string | null;
  addProject: Project;
  pinProject: null;
  getBoard: Board;
  getFinished: FinishedTask[];
  addTask: null;
  approveIssue: null;
  importIssues: { added: number };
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
  writeReport: WriteResult;
  editReport: null;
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
  checkServer: { hostKey: string; fingerprint: string };
  /** Where the file is, or null when the user changes their mind. */
  chooseKeyFile: string | null;
  replaceServerKey: null;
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
  checkRelease: ReleaseCheck;
  releaseProject: null;
  checkTake: TakeCheck;
  takeProject: null;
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

export type { RefusalReason };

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
  /** Calls the listener with everything a terminal shows. Returns a function that stops it. */
  onTerminal: (listener: (output: TerminalOutput) => void) => () => void;
  /** The user clicked a notification of Windows. */
  onOpen: (listener: (target: NoticeTarget) => void) => () => void;
  /** The user closed the window while agents work. */
  onClosing: (listener: () => void) => () => void;
};
