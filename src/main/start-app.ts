import { join } from 'node:path';
import { app, dialog } from 'electron';
import { createHandlers } from './ipc/create-handlers';
import { announceChanges, handleRequests } from './ipc/handle-requests';
import {
  createChanges,
  createWorkService,
  createWorkspaces,
  Dalang,
  Supervisor,
  type AgentProvider,
} from './modules/agents';
import { createBoardService } from './modules/board';
import { createProjectService } from './modules/projects';
import { Broker, createPermissionService } from './modules/vault';
import { openDatabase } from './platform/database';
import { createEventBus } from './platform/event-bus';
import { createEventLog } from './platform/event-log';
import { chooseFolder, isFolder } from './platform/folders';
import { migrations } from './platform/migrations';
import { restrictWebContents } from './platform/restrict-web-contents';
import { createMainWindow, loadPage, showMainWindow } from './platform/window';

async function start(provider: AgentProvider): Promise<void> {
  await app.whenReady();
  const database = openDatabase(join(app.getPath('userData'), 'dalang-kelir.sqlite'), migrations);
  const bus = createEventBus(createEventLog(database));
  const projects = createProjectService({ bus, isFolder });
  const board = createBoardService(bus);
  // Next to the data folder and not inside it, because agents may never read that one.
  const worktrees = `${app.getPath('userData')}-worktrees`;
  const workspaces = createWorkspaces(worktrees);
  const permissions = createPermissionService(bus);
  const broker = new Broker({ bus, board, permissions });
  const supervisor = new Supervisor({ bus, board, broker, projects, provider, workspaces });
  supervisor.recover();
  const dalang = new Dalang({ bus, board, projects, provider, supervisor });
  const work = createWorkService({ bus, board, projects, changes: createChanges(worktrees) });
  app.on('will-quit', () => {
    supervisor.close();
    database.close();
  });

  restrictWebContents();
  const window = createMainWindow();
  handleRequests(
    window,
    createHandlers({
      projects,
      board,
      supervisor,
      dalang,
      work,
      broker,
      permissions,
      chooseFolder: () => chooseFolder(window),
    }),
  );
  announceChanges(window, bus);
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
