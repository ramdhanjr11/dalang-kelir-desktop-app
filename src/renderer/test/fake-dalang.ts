import { vi } from 'vitest';
import type { DalangApi, Result } from '../../shared/api';
import type { Board, Task } from '../../shared/board';
import type { ProjectSummary } from '../../shared/project';
import { defaultRules } from '../../shared/rules';
import { createAnnouncements } from './fake-announcements';

export const succeed = <Value>(value: Value): Promise<Result<Value>> =>
  Promise.resolve({ ok: true, value });

const fail = (): Promise<Result<never>> => Promise.resolve({ ok: false, reason: 'not_found' });

export function createTask(change: Partial<Task> & Pick<Task, 'id' | 'title'>): Task {
  return {
    description: '',
    status: 'issue',
    priority: 'medium',
    source: { kind: 'local', by: 'you' },
    ...change,
  };
}

export const project = { id: 'store', name: 'Online store', folder: 'C:/store' };

export function createSummary(change: Partial<ProjectSummary> = {}): ProjectSummary {
  const quiet = { needsYou: 0, running: 0, left: 0, activeTasks: [] };
  const off = { isDalangThinking: false, isKeepingAwake: false };
  return { ...project, isPinned: true, ...quiet, ...off, ...change };
}

const permissions = { push: 'ask', command: 'ask', delete: 'deny' } as const;

export function createBoard(tasks: Task[] = []): Board {
  return {
    project,
    doneCount: 7,
    agentLimit: 3,
    permissions,
    isDalangThinking: false,
    waitingSchedules: 0,
    tasks,
  };
}

function createChatRequests() {
  return {
    handOverChat: vi.fn<DalangApi['handOverChat']>(() => succeed(null)),
    copyText: vi.fn<DalangApi['copyText']>(() => succeed(null)),
    openLink: vi.fn<DalangApi['openLink']>(() => succeed(null)),
    getChat: vi.fn<DalangApi['getChat']>(() => succeed({ messages: [], isThinking: false })),
    openChatTerminal: vi.fn<DalangApi['openChatTerminal']>(() => succeed(null)),
    closeChatTerminal: vi.fn<DalangApi['closeChatTerminal']>(() => succeed(null)),
    readChatTerminal: vi.fn<DalangApi['readChatTerminal']>(() => succeed({ text: '', end: 0 })),
    typeInChatTerminal: vi.fn<DalangApi['typeInChatTerminal']>(() => succeed(null)),
    resizeChatTerminal: vi.fn<DalangApi['resizeChatTerminal']>(() => succeed(null)),
    stopAnswer: vi.fn<DalangApi['stopAnswer']>(() => succeed(null)),
    sendMessage: vi.fn<DalangApi['sendMessage']>(() => succeed(null)),
  };
}

function createBackupRequests() {
  return {
    exportBackup: vi.fn<DalangApi['exportBackup']>(() => succeed('dalang-backup.dalang')),
    chooseBackup: vi.fn<DalangApi['chooseBackup']>(() => succeed('dalang-backup.dalang')),
    openBackup: vi.fn<DalangApi['openBackup']>(() => fail()),
    getFinished: vi.fn<DalangApi['getFinished']>(() => succeed([])),
    importBackup: vi.fn<DalangApi['importBackup']>(() => succeed(null)),
  };
}

function createVaultRequests() {
  return {
    getVault: vi.fn<DalangApi['getVault']>(() => succeed({ status: 'empty', accounts: [] })),
    createVault: vi.fn<DalangApi['createVault']>(() => succeed(null)),
    unlockVault: vi.fn<DalangApi['unlockVault']>(() => succeed(null)),
    lockVault: vi.fn<DalangApi['lockVault']>(() => succeed(null)),
    startVaultOver: vi.fn<DalangApi['startVaultOver']>(() => succeed(null)),
    connectAccount: vi.fn<DalangApi['connectAccount']>(() => succeed(null)),
    replaceKey: vi.fn<DalangApi['replaceKey']>(() => succeed(null)),
    checkServer: vi.fn<DalangApi['checkServer']>(() =>
      succeed({ hostKey: `ssh-ed25519 ${'A'.repeat(68)}`, fingerprint: 'SHA256:pretend' }),
    ),
    chooseKeyFile: vi.fn<DalangApi['chooseKeyFile']>(() => succeed('C:/keys/deploy')),
    replaceServerKey: vi.fn<DalangApi['replaceServerKey']>(() => succeed(null)),
    disconnectAccount: vi.fn<DalangApi['disconnectAccount']>(() => succeed(null)),
    allowAccount: vi.fn<DalangApi['allowAccount']>(() => succeed(null)),
    removeAccess: vi.fn<DalangApi['removeAccess']>(() => succeed(null)),
    setAccess: vi.fn<DalangApi['setAccess']>(() => succeed(null)),
  };
}

function createSyncRequests() {
  return {
    getSync: vi.fn<DalangApi['getSync']>(() => succeed({ status: 'off', computers: [] })),
    checkSync: vi.fn<DalangApi['checkSync']>(() => succeed(null)),
    startSync: vi.fn<DalangApi['startSync']>(() => succeed(null)),
    joinSync: vi.fn<DalangApi['joinSync']>(() => succeed(null)),
    signInAgain: vi.fn<DalangApi['signInAgain']>(() => succeed(null)),
    cancelSignIn: vi.fn<DalangApi['cancelSignIn']>(() => succeed(null)),
    enterNewKey: vi.fn<DalangApi['enterNewKey']>(() => succeed(null)),
    setNotices: vi.fn<DalangApi['setNotices']>(() => succeed(null)),
    setAwake: vi.fn<DalangApi['setAwake']>(() => succeed(null)),
    countUnreadable: vi.fn<DalangApi['countUnreadable']>(() => succeed(0)),
    closeApp: vi.fn<DalangApi['closeApp']>(() => succeed(null)),
    copyRecoveryKey: vi.fn<DalangApi['copyRecoveryKey']>(() => succeed(null)),
    shareKeys: vi.fn<DalangApi['shareKeys']>(() => succeed(null)),
    importIssues: vi.fn<DalangApi['importIssues']>(() => succeed({ added: 2 })),
    checkRelease: vi.fn<DalangApi['checkRelease']>(() => succeed({ unsent: 0, hasOwnWork: false })),
    releaseProject: vi.fn<DalangApi['releaseProject']>(() => succeed(null)),
    checkTake: vi.fn<DalangApi['checkTake']>(() => succeed({ isSignedIn: true, missingKeys: [] })),
    takeProject: vi.fn<DalangApi['takeProject']>(() => succeed(null)),
    getConflicts: vi.fn<DalangApi['getConflicts']>(() => succeed([])),
    hideConflicts: vi.fn<DalangApi['hideConflicts']>(() => succeed(null)),
    removeComputer: vi.fn<DalangApi['removeComputer']>(() => succeed(null)),
    leaveSync: vi.fn<DalangApi['leaveSync']>(() => succeed(null)),
  };
}

function createEditRequests() {
  return {
    editTask: vi.fn<DalangApi['editTask']>(() => succeed(null)),
    removeTask: vi.fn<DalangApi['removeTask']>(() => succeed(null)),
    restoreTask: vi.fn<DalangApi['restoreTask']>(() => succeed(null)),
    changeProject: vi.fn<DalangApi['changeProject']>(() => succeed(null)),
    archiveProject: vi.fn<DalangApi['archiveProject']>(() => succeed(null)),
    bringBackProject: vi.fn<DalangApi['bringBackProject']>(() => succeed(null)),
    listArchived: vi.fn<DalangApi['listArchived']>(() => succeed([])),
  };
}

function createWorkRequests() {
  return {
    getAddition: vi.fn<DalangApi['getAddition']>(() => succeed({ status: 'none' })),
    addToProject: vi.fn<DalangApi['addToProject']>(() => succeed({ isCopyKept: false })),
  };
}

function createReportRequests() {
  return {
    getReport: vi.fn<DalangApi['getReport']>(() => fail()),
    writeReport: vi.fn<DalangApi['writeReport']>(() => succeed({})),
    editReport: vi.fn<DalangApi['editReport']>(() => succeed(null)),
    addReportWork: vi.fn<DalangApi['addReportWork']>(() => succeed(null)),
    leaveOutOfReport: vi.fn<DalangApi['leaveOutOfReport']>(() => succeed(null)),
    restoreReport: vi.fn<DalangApi['restoreReport']>(() => succeed(null)),
  };
}

function createRequests(board: Board) {
  const running = board.tasks.filter(({ status }) => status === 'running').length;
  return {
    listProjects: vi.fn<DalangApi['listProjects']>(() => succeed([createSummary({ running })])),
    pinProject: vi.fn<DalangApi['pinProject']>(() => succeed(null)),
    chooseFolder: vi.fn<DalangApi['chooseFolder']>(() => succeed('C:/store')),
    addProject: vi.fn<DalangApi['addProject']>(() => succeed(project)),
    getBoard: vi.fn<DalangApi['getBoard']>(() => succeed(board)),
    addTask: vi.fn<DalangApi['addTask']>(() => succeed(null)),
    approveIssue: vi.fn<DalangApi['approveIssue']>(() => succeed(null)),
    setPriority: vi.fn<DalangApi['setPriority']>(() => succeed(null)),
    reorderTask: vi.fn<DalangApi['reorderTask']>(() => succeed(null)),
    startTask: vi.fn<DalangApi['startTask']>(() => succeed(null)),
    pauseTask: vi.fn<DalangApi['pauseTask']>(() => succeed(null)),
    stopAll: vi.fn<DalangApi['stopAll']>(() => succeed(null)),
    decideAction: vi.fn<DalangApi['decideAction']>(() => succeed(null)),
    setPermission: vi.fn<DalangApi['setPermission']>(() => succeed(null)),
    handOverTask: vi.fn<DalangApi['handOverTask']>(() => succeed(null)),
    getSchedules: vi.fn<DalangApi['getSchedules']>(() => succeed([])),
    addSchedule: vi.fn<DalangApi['addSchedule']>(() => succeed(null)),
    removeSchedule: vi.fn<DalangApi['removeSchedule']>(() => succeed(null)),
    approveSchedule: vi.fn<DalangApi['approveSchedule']>(() => succeed(null)),
    skipSchedule: vi.fn<DalangApi['skipSchedule']>(() => succeed(null)),
    getInbox: vi.fn<DalangApi['getInbox']>(() => succeed({ waiting: [], answered: [] })),
    getUsage: vi.fn<DalangApi['getUsage']>(() => succeed([])),
    getRules: vi.fn<DalangApi['getRules']>(() =>
      succeed({ rules: defaultRules, spentTodayUsd: 1.2 }),
    ),
    setRules: vi.fn<DalangApi['setRules']>(() => succeed(null)),
    getWork: vi.fn<DalangApi['getWork']>(() => fail()),
    openTerminal: vi.fn<DalangApi['openTerminal']>(() => succeed(null)),
    signInToClaude: vi.fn<DalangApi['signInToClaude']>(() => succeed(null)),
    listChanges: vi.fn<DalangApi['listChanges']>(() => succeed([])),
    readChange: vi.fn<DalangApi['readChange']>(() => succeed({ lines: [], isCut: false })),
  };
}

/** Puts a main process that always succeeds behind the UI. Replace a request to change that. */
export function installFakeDalang(board: Board = createBoard()) {
  const { channels, announce } = createAnnouncements();
  const fake = {
    ...createRequests(board),
    ...createChatRequests(),
    ...createBackupRequests(),
    ...createVaultRequests(),
    ...createSyncRequests(),
    ...createEditRequests(),
    ...createReportRequests(),
    ...createWorkRequests(),
    ...channels,
  } satisfies DalangApi;
  window.dalang = fake;
  return { ...fake, ...announce };
}
