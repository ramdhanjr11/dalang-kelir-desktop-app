import { join } from 'node:path';
import { app, clipboard, dialog, net, shell, type BrowserWindow } from 'electron';
import { OPEN_CHANNEL } from '../shared/request-names';
import { createHandlers } from './ipc/create-handlers';
import { announce, handleRequests } from './ipc/handle-requests';
import { createServices } from './create-services';
import {
  createBranches,
  createAdditions,
  createChanges,
  createWorkspaces,
  type AgentProvider,
} from './modules/agents';
import { KeepAwake } from './modules/awake';
import { Notices, type ShowNotice } from './modules/notices';
import type { Schedules } from './modules/schedules';
import { createDrive, createGoogle, type Google, type OpenDrive, type Sync } from './modules/sync';
import { createServicesOnline, type Services, type KeyStore } from './modules/vault';
import { createBackupFiles } from './platform/backup-files';
import { guardClosing } from './platform/background';
import { openDatabase } from './platform/database';
import { createEventBus } from './platform/event-bus';
import { createEventLog } from './platform/event-log';
import { chooseFile, chooseFolder, isFolder } from './platform/folders';
import { findRemote } from './platform/git';
import { createKeyFile } from './platform/key-file';
import { migrations } from './platform/migrations';
import { repositories } from './platform/repository';
import { recoverPage } from './platform/recover-page';
import { restrictWebContents } from './platform/restrict-web-contents';
import { createTaskbarCount, nameApp, showNotification } from './platform/notify';
import { createStayAwake } from './platform/stay-awake';
import { openTerminal } from './platform/terminal';
import { createMainWindow, loadPage, loadPageAgain, showMainWindow } from './platform/window';

const CHECK_EVERY = 15_000;
/** Soon enough to follow the work on another computer. */
const SYNC_EVERY = 30_000;

/** What reaches outside the app, apart from the AI. A test replaces it. */
export interface Online {
  services: Services;
  google: Google;
  openDrive: OpenDrive;
  showNotice: ShowNotice;
}

const openLink = (url: string) => shell.openExternal(url);

function createOnline(): Online {
  const fetch = (url: string, options: RequestInit) => net.fetch(url, options);
  return {
    services: createServicesOnline(fetch),
    google: createGoogle(fetch, openLink),
    openDrive: createDrive(fetch),
    showNotice: showNotification,
  };
}

interface Regular {
  schedules: Schedules;
  sync: Sync;
  keys: KeyStore;
}

function checkRegularly({ schedules, sync, keys }: Regular): void {
  // Nothing can be synced before the Vault is unlocked, so that is when to start.
  keys.onChange(() => void sync.check());
  const clocks = [
    setInterval(() => void schedules.check(), CHECK_EVERY),
    setInterval(() => void sync.check(), SYNC_EVERY),
  ];
  app.on('will-quit', () => {
    clocks.forEach(clearInterval);
  });
}

/** Opens the saved data and builds everything that works with it. */
function openServices(provider: AgentProvider, online: Online) {
  const database = openDatabase(join(app.getPath('userData'), 'dalang-kelir.sqlite'), migrations);
  const bus = createEventBus(createEventLog(database));
  // Next to the data folder and not inside it, because agents may never read that one.
  const worktrees = `${app.getPath('userData')}-worktrees`;
  const services = createServices({
    bus,
    provider,
    workspaces: createWorkspaces(worktrees),
    changes: createChanges(worktrees),
    additions: createAdditions(worktrees),
    branches: createBranches(worktrees),
    isFolder,
    ...online,
    findRemote,
    keyFile: createKeyFile(join(app.getPath('userData'), 'keys')),
  });
  return { ...services, bus, database };
}

/** Goes on where the app stopped, but only with projects that are still on this computer. */
async function followMoves(services: ReturnType<typeof openServices>): Promise<void> {
  const { supervisor, dalang, schedules, sync, keys, bus } = services;
  const recover = () => {
    supervisor.recoverAll();
    schedules.recover();
  };
  bus.onMerged(() => {
    supervisor.abandonMoved();
    dalang.abandonMoved();
  });
  sync.onFirst(recover);
  // Only then it is known whether there are other computers.
  await keys.readStatus();
  recover();
}

/** Tells what happened while the window is not in front. A click opens it. */
function createNotices(
  window: BrowserWindow,
  services: ReturnType<typeof openServices>,
  showNotice: ShowNotice,
): Notices {
  const notices = new Notices({
    ...services,
    isInFront: () => !window.isDestroyed() && window.isFocused(),
    showCount: createTaskbarCount(window),
    show: (notice) => {
      showNotice(notice, () => {
        showMainWindow();
        window.webContents.send(OPEN_CHANNEL, notice.target);
      });
    },
  });
  app.on('will-quit', () => {
    notices.close();
  });
  return notices;
}

function createKeepAwake(services: ReturnType<typeof openServices>): KeepAwake {
  const keepAwake = new KeepAwake({ ...services, stayAwake: createStayAwake() });
  app.on('will-quit', () => {
    keepAwake.close();
  });
  return keepAwake;
}

async function start(provider: AgentProvider, online: Online): Promise<void> {
  await app.whenReady();
  const services = openServices(provider, online);
  const { supervisor } = services;
  await followMoves(services);
  checkRegularly(services);
  app.on('will-quit', () => {
    supervisor.close();
    services.dalang.close();
    services.database.close();
  });

  restrictWebContents();
  nameApp();
  const window = createMainWindow();
  const notices = createNotices(window, services, online.showNotice);
  const keepAwake = createKeepAwake(services);
  handleRequests(
    window,
    createHandlers({
      ...services,
      keepAwake,
      provider,
      repositories,
      services: online.services,
      chooseFolder: () => chooseFolder(window),
      chooseKeyFile: () => chooseFile(window),
      backupFiles: createBackupFiles(window),
      copyText: (text) => clipboard.writeText(text),
      openTerminal,
      closeApp: guardClosing(window, () => supervisor.isWorking),
      setNotices: (settings) => {
        notices.set(settings);
      },
      openLink,
    }),
  );
  announce(window, { ...services, keepAwake });
  recoverPage(window, () => loadPageAgain(window));
  await loadPage(window);
}

function reportFailure(error: unknown): void {
  console.error('Dalang Kelir could not start.', error);
  const title = app.getLocale().startsWith('id')
    ? 'Dalang Kelir tidak bisa dibuka'
    : 'Dalang Kelir could not start';
  dialog.showErrorBox(title, String(error));
  app.exit(1);
}

/** Everything the app needs, except which AI it talks to. A test also replaces the other services. */
export function startApp(provider: AgentProvider, online = createOnline()): void {
  app.on('window-all-closed', () => {
    app.quit();
  });

  // Two copies would write to the same data.
  if (app.requestSingleInstanceLock()) {
    app.on('second-instance', showMainWindow);
    start(provider, online).catch(reportFailure);
  } else {
    app.quit();
  }
}
