import { contextBridge, ipcRenderer } from 'electron';
import {
  CHANGED_CHANNEL,
  CLOSING_CHANNEL,
  DRAFT_CHANNEL,
  OPEN_CHANNEL,
  requestNames,
  TERMINAL_CHANNEL,
} from '../shared/request-names';

const requests = Object.fromEntries(
  requestNames.map((name) => [
    name,
    (input?: unknown): Promise<unknown> => ipcRenderer.invoke(name, input),
  ]),
);

/** The page never gets the event itself, because that leads back to ipcRenderer. */
const listenTo = (channel: string) => (listener: (content: unknown) => void) => {
  const handle = (_event: unknown, content: unknown) => {
    listener(content);
  };
  ipcRenderer.on(channel, handle);
  return () => {
    ipcRenderer.off(channel, handle);
  };
};

contextBridge.exposeInMainWorld('dalang', {
  ...requests,
  onChange: listenTo(CHANGED_CHANNEL),
  onDraft: listenTo(DRAFT_CHANNEL),
  onTerminal: listenTo(TERMINAL_CHANNEL),
  onOpen: listenTo(OPEN_CHANNEL),
  onClosing: listenTo(CLOSING_CHANNEL),
});
