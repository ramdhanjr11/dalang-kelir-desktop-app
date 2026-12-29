import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { app, BrowserWindow, screen } from 'electron';
import { RECOVERED } from '../../shared/request-names';
import { fitWindow, readPlace, rememberPlace, SMALLEST } from './window-place';

// Same colour as --bg in design/tokens.css, shown before the page has loaded.
const BACKGROUND = '#141b33';

function getPageUrl(): string {
  const developmentUrl = process.env['ELECTRON_RENDERER_URL'];
  if (!app.isPackaged && developmentUrl) return developmentUrl;
  return pathToFileURL(join(__dirname, '../renderer/index.html')).href;
}

export function createMainWindow(): BrowserWindow {
  const path = join(app.getPath('userData'), 'window.json');
  const place = readPlace(path);
  const display = place ? screen.getDisplayMatching(place) : screen.getPrimaryDisplay();
  const window = new BrowserWindow({
    ...fitWindow(place, display.workArea),
    minWidth: SMALLEST.width,
    minHeight: SMALLEST.height,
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
  rememberPlace(window, path);
  window.once('ready-to-show', () => {
    if (place?.isMaximized) window.maximize();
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
