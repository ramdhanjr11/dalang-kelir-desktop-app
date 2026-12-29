import { join } from 'node:path';
import { app, clipboard, dialog, shell } from 'electron';
import { createHandlers } from './ipc/create-handlers';
import { announceChanges, announceDrafts, handleRequests } from './ipc/handle-requests';
import { createServices } from './create-services';
import { createChanges, createWorkspaces, type AgentProvider } from './modules/agents';
import { createBackupFiles } from './platform/backup-files';
import { openDatabase } from './platform/database';
import { createEventBus } from './platform/event-bus';
import { createEventLog } from './platform/event-log';
import { chooseFolder, isFolder } from './platform/folders';
import { createKeyFile } from './platform/key-file';
import { migrations } from './platform/migrations';
import { restrictWebContents } from './platform/restrict-web-contents';
import { openTerminal } from './platform/terminal';
import { createMainWindow, loadPage, showMainWindow } from './platform/window';

const CHECK_EVERY = 15_000;

async function start(provider: AgentProvider): Promise<void> {
  await app.whenReady();
  const database = openDatabase(join(app.getPath('userData'), 'dalang-kelir.sqlite'), migrations);
  const bus = createEventBus(createEventLog(database));
  // Next to the data folder and not inside it, because agents may never read that one.
  const worktrees = `${app.getPath('userData')}-worktrees`;
  const services = createServices({
    bus,
    provider,
    workspaces: createWorkspaces(worktrees),
    changes: createChanges(worktrees),
    isFolder,
    keyFile: createKeyFile(join(app.getPath('userData'), 'keys')),
  });
  const { supervisor, schedules } = services;
  supervisor.recover();
  schedules.recover();
  const clock = setInterval(() => void schedules.check(), CHECK_EVERY);
  app.on('will-quit', () => {
    clearInterval(clock);
    supervisor.close();
    database.close();
  });

  restrictWebContents();
  const window = createMainWindow();
  handleRequests(
    window,
    createHandlers({
      ...services,
      chooseFolder: () => chooseFolder(window),
      backupFiles: createBackupFiles(window),
      copyText: (text) => clipboard.writeText(text),
      openTerminal,
      openLink: (url) => shell.openExternal(url),
    }),
  );
  announceChanges(window, { bus, keys: services.keys });
  announceDrafts(window, services.dalang);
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

/** Everything the app needs, except which AI it talks to. */
export function startApp(provider: AgentProvider): void {
  app.on('window-all-closed', () => {
    app.quit();
  });

  // Two copies would write to the same data.
  if (app.requestSingleInstanceLock()) {
    app.on('second-instance', showMainWindow);
    start(provider).catch(reportFailure);
  } else {
    app.quit();
  }
}
