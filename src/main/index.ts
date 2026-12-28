import { join } from 'node:path';
import { app, dialog } from 'electron';
import { openDatabase } from './platform/database';
import { migrations } from './platform/migrations';
import { restrictWebContents } from './platform/restrict-web-contents';
import { openMainWindow, showMainWindow } from './platform/window';

async function start(): Promise<void> {
  await app.whenReady();
  const database = openDatabase(join(app.getPath('userData'), 'dalang-kelir.sqlite'), migrations);
  app.on('will-quit', () => {
    database.close();
  });
  restrictWebContents();
  await openMainWindow();
}

app.on('window-all-closed', () => {
  app.quit();
});

// Two copies would write to the same data.
if (app.requestSingleInstanceLock()) {
  app.on('second-instance', showMainWindow);
  start().catch((error: unknown) => {
    console.error('Dalang Kelir could not start.', error);
    dialog.showErrorBox('Dalang Kelir could not start', String(error));
    app.exit(1);
  });
} else {
  app.quit();
}
