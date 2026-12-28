import { app, session } from 'electron';
import { isSamePage } from './is-same-page';

/** Keeps every page inside the app: no other pages, windows, embeds or device permissions. */
export function restrictWebContents(): void {
  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-navigate', (event) => {
      if (!isSamePage(event.url, contents.getURL())) event.preventDefault();
    });
    contents.on('will-attach-webview', (event) => {
      event.preventDefault();
    });
  });
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, respond) => {
    respond(false);
  });
}
