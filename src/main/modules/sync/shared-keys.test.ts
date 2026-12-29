import { beforeEach, expect, it, vi } from 'vitest';
import { createMemoryFiles } from '../../test/create-pretend-google';
import { createSyncComputer, type TestComputer } from '../../test/create-sync-computer';

let drive: ReturnType<typeof createMemoryFiles>;
let first: TestComputer;
let second: TestComputer;

beforeEach(async () => {
  drive = createMemoryFiles();
  const create = (name: string) => createSyncComputer(name, () => drive.files);
  [first, second] = await Promise.all([create('Computer a'), create('Computer b')]);
  await first.sync.start('pretend-secret');
  await second.sync.join(await first.sync.writeRecoveryKey());
  await first.accounts.connect('Work', KEY);
});

const KEY = 'key-of-me';
const readKey = ({ keys, accounts }: TestComputer) =>
  keys.use(accounts.list()[0]?.id ?? '', (key) => Promise.resolve(key));
const listKeyFiles = () => [...drive.saved.values()].filter(({ name }) => name.startsWith('keys.'));

it('keeps keys here until both computers share them', async () => {
  await first.sync.check();
  await second.sync.check();
  expect(second.accounts.list()).toMatchObject([{ name: 'Work', hasKey: false }]);
  expect(listKeyFiles()).toEqual([]);
  await first.sync.shareKeys(true);
  expect(first.sync.read().sharesKeys).toBe(true);
  await second.sync.check();
  expect(second.accounts.list()).toMatchObject([{ hasKey: false }]);
  await second.sync.shareKeys(true);
  expect(await readKey(second)).toBe(KEY);
  expect(JSON.stringify([...drive.saved.values()])).not.toContain(KEY);
});

it('never shares the sign-in or replaces a key that is already there', async () => {
  await first.sync.shareKeys(true);
  await second.sync.shareKeys(true);
  await first.accounts.replaceKey(first.accounts.list()[0]?.id ?? '', 'key-of-me-2');
  await first.sync.check();
  await second.sync.check();
  expect(await readKey(second)).toBe(KEY);
  const spy = vi.spyOn(second.keys, 'use');
  await second.sync.check();
  expect(spy.mock.calls.map(([id]) => id)).toEqual(['sync']);
  expect(listKeyFiles()).toHaveLength(2);
});

it('takes its keys out of Google Drive when switched off or disconnected', async () => {
  await first.sync.shareKeys(true);
  await second.sync.shareKeys(true);
  await first.sync.shareKeys(false);
  expect(listKeyFiles()).toHaveLength(1);
  expect(await readKey(first)).toBe(KEY);
  await second.sync.leave();
  expect(listKeyFiles()).toEqual([]);
});

it('encrypts the keys again when a computer is removed', async () => {
  await first.sync.shareKeys(true);
  await second.sync.shareKeys(true);
  const [before] = listKeyFiles();
  await first.sync.removeComputer(second.id);
  expect(listKeyFiles()).toHaveLength(1);
  expect(listKeyFiles()[0]?.name).not.toBe(before?.name);
  expect(first.sync.read().sharesKeys).toBe(true);
});
