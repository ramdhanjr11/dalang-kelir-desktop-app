import type { KeyFile } from '../platform/key-file';

/** What would be on the disk, readable for a test. */
export function createMemoryKeyFile(content?: string): KeyFile & { content: string | undefined } {
  const file = {
    content,
    read: () => Promise.resolve(file.content),
    write: (next: string) => {
      file.content = next;
      return Promise.resolve();
    },
    remove: () => {
      file.content = undefined;
      return Promise.resolve();
    },
  };
  return file;
}
