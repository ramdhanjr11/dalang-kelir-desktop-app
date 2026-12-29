import { app, Menu, Tray, type BrowserWindow } from 'electron';
import icon from '../../../build/icon.ico?asset';
import type { CloseChoice } from '../../shared/closing';
import { CLOSING_CHANNEL } from '../../shared/request-names';
import { showMainWindow } from './window';

// The page chooses the language, but this menu belongs to Windows.
const texts = {
  en: { open: 'Open Dalang Kelir', close: 'Stop agents and close' },
  id: { open: 'Buka Dalang Kelir', close: 'Hentikan wayang dan tutup' },
};

function createTray(language: CloseChoice['language']): Tray {
  const { open, close } = texts[language];
  const quit = () => {
    app.quit();
  };
  const tray = new Tray(icon);
  tray.setToolTip('Dalang Kelir');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: open, click: showMainWindow },
      { label: close, click: quit },
    ]),
  );
  tray.on('click', showMainWindow);
  return tray;
}

/** Asks before the window closes while agents work. Returns what carries out the answer. */
export function guardClosing(
  window: BrowserWindow,
  isWorking: () => boolean,
): (choice: CloseChoice) => void {
  let isQuitting = false;
  let tray: Tray | undefined;
  app.on('before-quit', () => {
    isQuitting = true;
  });
  window.on('close', (event) => {
    // A crashed page could not ask, and then the window would never close.
    if (isQuitting || !isWorking() || window.webContents.isCrashed()) return;
    event.preventDefault();
    window.webContents.send(CLOSING_CHANNEL);
  });
  window.on('show', () => {
    tray?.destroy();
    tray = undefined;
  });
  return ({ keepWorking, language }) => {
    if (!keepWorking) {
      app.quit();
      return;
    }
    tray ??= createTray(language);
    window.hide();
  };
}
