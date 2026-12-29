import { randomUUID } from 'node:crypto';
import { vi } from 'vitest';
import type { CloudFiles, Google } from '../modules/sync';

/** Files that live as long as the test, shared by every computer that gets the same ones. */
export function createMemoryFiles() {
  const saved = new Map<string, { name: string; text: string }>();
  const files: CloudFiles = {
    list: () => Promise.resolve([...saved].map(([id, { name }]) => ({ id, name }))),
    read: (id) => Promise.resolve(saved.get(id)?.text ?? ''),
    write: (name, text, id = randomUUID()) => {
      saved.set(id, { name, text });
      return Promise.resolve();
    },
    remove: (id) => {
      saved.delete(id);
      return Promise.resolve();
    },
  };
  return { files, saved };
}

export const createPretendGoogle = () => ({
  signIn: vi.fn<Google['signIn']>(() => Promise.resolve('pretend-refresh-token')),
  getToken: vi.fn<Google['getToken']>(() => Promise.resolve('pretend-token')),
});
