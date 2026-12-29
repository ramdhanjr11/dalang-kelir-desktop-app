import { app, nativeImage, Notification, type BrowserWindow } from 'electron';
import { BADGE_SIZE, drawBadge } from './draw-badge';

/** Windows needs it to know which app a notification belongs to. Same as in the installer. */
export function nameApp(): void {
  app.setAppUserModelId(app.isPackaged ? 'com.dalangkelir.desktop' : process.execPath);
}

// Without this the notification could be thrown away before it is clicked.
const shown = new Set<Notification>();

export function showNotification(
  { title, body }: { title: string; body: string },
  onClick: () => void,
): void {
  if (!Notification.isSupported()) return;
  const notification = new Notification({ title, body });
  const forget = () => {
    shown.delete(notification);
  };
  notification.on('click', () => {
    forget();
    onClick();
  });
  notification.on('failed', forget);
  shown.add(notification);
  notification.show();
}

/** Shows how much waits on the icon in the taskbar. */
export function createTaskbarCount(window: BrowserWindow): (count: number, text: string) => void {
  let draw: () => void = () => undefined;
  // Windows forgets it while the window is hidden.
  window.on('show', () => {
    draw();
  });
  return (count, text) => {
    draw = () => {
      if (window.isDestroyed()) return;
      const size = { width: BADGE_SIZE, height: BADGE_SIZE };
      const image = count > 0 ? nativeImage.createFromBitmap(drawBadge(count), size) : null;
      window.setOverlayIcon(image, count > 0 ? text : '');
    };
    draw();
  };
}
