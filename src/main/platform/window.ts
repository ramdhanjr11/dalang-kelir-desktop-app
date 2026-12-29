import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { app, BrowserWindow } from 'electron';
import { RECOVERED } from '../../shared/request-names';

// Same colour as --bg in design/tokens.css, shown before the page has loaded.
const BACKGROUND = '#141b33';

function getPageUrl(): string {
  const developmentUrl = process.env['ELECTRON_RENDERER_URL'];
  if (!app.isPackaged && developmentUrl) return developmentUrl;
  return pathToFileURL(join(__dirname, '../renderer/index.html')).href;
}

export function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1280,
    height: 940,
    minWidth: 980,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: BACKGROUND,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  window.once('ready-to-show', () => {
    window.show();
  });
  return window;
}

export async function loadPage(window: BrowserWindow): Promise<void> {
  await window.loadURL(getPageUrl());
}

/** The page says that it had to start again. */
export async function loadPageAgain(window: BrowserWindow): Promise<void> {
  if (window.isDestroyed()) return;
  await window.loadURL(`${getPageUrl()}#${RECOVERED}`);
}

export function showMainWindow(): void {
  const [window] = BrowserWindow.getAllWindows();
  if (!window) return;
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}
