import { join } from 'node:path';
import { app, dialog } from 'electron';
import { createHandlers } from './ipc/create-handlers';
import { announceChanges, handleRequests } from './ipc/handle-requests';
import { createBoardService } from './modules/board';
import { createProjectService } from './modules/projects';
import { openDatabase } from './platform/database';
import { createEventBus } from './platform/event-bus';
import { createEventLog } from './platform/event-log';
import { chooseFolder, isFolder } from './platform/folders';
import { migrations } from './platform/migrations';
import { restrictWebContents } from './platform/restrict-web-contents';
import { createMainWindow, loadPage, showMainWindow } from './platform/window';

async function start(): Promise<void> {
  await app.whenReady();
  const database = openDatabase(join(app.getPath('userData'), 'dalang-kelir.sqlite'), migrations);
  app.on('will-quit', () => {
    database.close();
  });
  const bus = createEventBus(createEventLog(database));
  const projects = createProjectService({ bus, isFolder });
  const board = createBoardService(bus);

  restrictWebContents();
  const window = createMainWindow();
  handleRequests(
    window,
    createHandlers({ projects, board, chooseFolder: () => chooseFolder(window) }),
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

app.on('window-all-closed', () => {
  app.quit();
});

// Two copies would write to the same data.
if (app.requestSingleInstanceLock()) {
  app.on('second-instance', showMainWindow);
  start().catch(reportFailure);
} else {
  app.quit();
}
