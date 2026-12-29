import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createMemoryKeyFile } from '../../test/create-memory-key-file';
import { KeyStore } from './key-store';

const PASSWORD = 'a pretend password';
const KEY = 'pretend-key-1';
let file: ReturnType<typeof createMemoryKeyFile>;
let store: KeyStore;
const read = (id: string) => store.use(id, (key) => Promise.resolve(key));

beforeEach(async () => {
  file = createMemoryKeyFile();
  store = new KeyStore(file);
  await store.create(PASSWORD);
  await store.set('github', KEY);
});
afterEach(() => {
  vi.restoreAllMocks();
});

it('gives a key back after a restart, but only with the password', async () => {
  expect(file.content).not.toContain(KEY);
  expect(file.content).not.toContain(PASSWORD);
  store = new KeyStore(file);
  expect(await store.readStatus()).toBe('locked');
  await expect(read('github')).rejects.toThrow('vault_locked');
  await expect(store.set('other', KEY)).rejects.toThrow('vault_locked');
  await expect(store.unlock('another password')).rejects.toThrow('wrong_password');
  expect(await store.readStatus()).toBe('locked');
  await store.unlock(PASSWORD);
  expect(await read('github')).toBe(KEY);
});

it('locks again', async () => {
  await store.lock();
  expect(await store.readStatus()).toBe('locked');
  await expect(read('github')).rejects.toThrow('vault_locked');
});

it('replaces and deletes a key, and deletes also while locked', async () => {
  const before = file.content;
  await store.set('github', 'pretend-key-2');
  expect(await read('github')).toBe('pretend-key-2');
  expect(file.content).not.toBe(before);
  await store.lock();
  await store.delete('github');
  expect(file.content).not.toContain('github');
  await store.unlock(PASSWORD);
  await expect(read('github')).rejects.toThrow('not_found');
});

it('keeps every key when several are saved at once', async () => {
  await Promise.all(['a', 'b', 'c'].map((id) => store.set(id, `pretend-${id}`)));
  expect(await Promise.all(['a', 'b', 'c'].map(read))).toEqual([
    'pretend-a',
    'pretend-b',
    'pretend-c',
  ]);
});

it('refuses a key that was moved to another account', async () => {
  const content = JSON.parse(file.content ?? '') as { keys: Record<string, unknown> };
  content.keys['other'] = content.keys['github'];
  store = new KeyStore(createMemoryKeyFile(JSON.stringify(content)));
  await store.unlock(PASSWORD);
  await expect(read('other')).rejects.toThrow('wrong_password');
});

it('starts over without the password, and never replaces keys by accident', async () => {
  await store.lock();
  await expect(store.create('a different password')).rejects.toThrow('not_allowed');
  await store.startOver();
  expect(file.content).toBeUndefined();
  expect(await store.readStatus()).toBe('empty');
});

it('keeps a file that it cannot read, and logs nothing of it', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  file = createMemoryKeyFile('something private');
  store = new KeyStore(file);
  expect(await store.readStatus()).toBe('unreadable');
  await expect(store.create(PASSWORD)).rejects.toThrow('not_allowed');
  expect(file.content).toBe('something private');
  expect(JSON.stringify(log.mock.calls)).not.toContain('private');
});

it('tells when something changed, but not when a key was used', async () => {
  const listener = vi.fn();
  store.onChange(listener);
  await read('github');
  expect(listener).not.toHaveBeenCalled();
  await store.lock();
  expect(listener).toHaveBeenCalledOnce();
});
