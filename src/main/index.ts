import { app } from 'electron';
import { restrictWebContents } from './platform/restrict-web-contents';
import { openMainWindow } from './platform/window';

app.on('window-all-closed', () => {
  app.quit();
});

async function start(): Promise<void> {
  await app.whenReady();
  restrictWebContents();
  await openMainWindow();
}

start().catch((error: unknown) => {
  console.error('Dalang Kelir could not start.', error);
  app.exit(1);
});
