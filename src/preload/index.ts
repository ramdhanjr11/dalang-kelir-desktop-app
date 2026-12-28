import { contextBridge, ipcRenderer } from 'electron';
import { CHANGED_CHANNEL, requestNames } from '../shared/request-names';

const requests = Object.fromEntries(
  requestNames.map((name) => [
    name,
    (input?: unknown): Promise<unknown> => ipcRenderer.invoke(name, input),
  ]),
);

contextBridge.exposeInMainWorld('dalang', {
  ...requests,
  onChange: (listener: () => void) => {
    const handle = () => {
      listener();
    };
    ipcRenderer.on(CHANGED_CHANNEL, handle);
    return () => {
      ipcRenderer.off(CHANGED_CHANNEL, handle);
    };
  },
});
