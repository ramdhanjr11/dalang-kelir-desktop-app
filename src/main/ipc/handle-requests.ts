import { ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from 'electron';
import { CHANGED_CHANNEL, requestNames } from '../../shared/request-names';
import type { EventBus } from '../platform/event-bus';
import { answerRequest, type Handlers } from './answer-request';

/** Only the main page of the app window may ask for anything, not a frame inside it. */
function isFromApp(event: IpcMainInvokeEvent, window: BrowserWindow): boolean {
  return event.sender === window.webContents && event.senderFrame === window.webContents.mainFrame;
}

export function handleRequests(window: BrowserWindow, handlers: Handlers): void {
  for (const name of requestNames) {
    ipcMain.handle(name, (event, input: unknown) => {
      if (!isFromApp(event, window)) throw new Error('Refused a request from outside the app.');
      return answerRequest(handlers, name, input);
    });
  }
}

export function announceChanges(window: BrowserWindow, bus: EventBus): void {
  bus.onRecorded(() => {
    if (!window.isDestroyed()) window.webContents.send(CHANGED_CHANNEL);
  });
}
