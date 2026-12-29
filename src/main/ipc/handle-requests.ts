import { ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from 'electron';
import type { Draft } from '../../shared/chat';
import {
  CHANGED_CHANNEL,
  DRAFT_CHANNEL,
  requestNames,
  TERMINAL_CHANNEL,
} from '../../shared/request-names';
import type { KeepAwake } from '../modules/awake';
import type { Dalang } from '../modules/agents';
import type { Sync } from '../modules/sync';
import type { KeyStore } from '../modules/vault';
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

interface ChangeSources {
  bus: EventBus;
  keys: KeyStore;
  sync: Sync;
  dalang: Dalang;
  keepAwake: KeepAwake;
}

function announceChanges(
  window: BrowserWindow,
  { bus, keys, sync, dalang, keepAwake }: ChangeSources,
): void {
  const tell = () => {
    if (!window.isDestroyed()) window.webContents.send(CHANGED_CHANNEL);
  };
  bus.onRecorded(tell);
  bus.onMerged(tell);
  keys.onChange(tell);
  sync.onChange(tell);
  dalang.onChange(tell);
  keepAwake.onChange(tell);
}

function announceTerminals(window: BrowserWindow, dalang: Dalang): void {
  dalang.onOutput((output) => {
    if (!window.isDestroyed()) window.webContents.send(TERMINAL_CHANNEL, output);
  });
}

const SEND_DRAFT_EVERY = 50;

/** Sends what Dalang is writing, but not every single word on its own. */
function announceDrafts(window: BrowserWindow, dalang: Dalang): void {
  const waiting = new Map<string, Draft>();
  dalang.onDraft((draft) => {
    if (waiting.size === 0) {
      setTimeout(() => {
        const drafts = [...waiting.values()];
        waiting.clear();
        if (window.isDestroyed()) return;
        drafts.forEach((newest) => {
          window.webContents.send(DRAFT_CHANNEL, newest);
        });
      }, SEND_DRAFT_EVERY);
    }
    waiting.set(draft.projectId, draft);
  });
}

/** Keeps the page up to date without being asked. */
export function announce(window: BrowserWindow, sources: ChangeSources): void {
  announceChanges(window, sources);
  announceDrafts(window, sources.dalang);
  announceTerminals(window, sources.dalang);
}
