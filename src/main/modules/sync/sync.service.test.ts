import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Refusal } from '../../refusal';
import { createMemoryBus } from '../../test/create-memory-bus';
import { createMemoryKeyFile } from '../../test/create-memory-key-file';
import { createMemoryFiles, createPretendGoogle } from '../../test/create-pretend-google';
import { KeyStore } from '../vault';
import { Sync } from './sync.service';

const SECRET = 'pretend-secret';
let drive: ReturnType<typeof createMemoryFiles>;

async function createComputer(name: string) {
  const keyFile = createMemoryKeyFile();
  const keys = new KeyStore(keyFile);
  await keys.create('a pretend password');
  const google = createPretendGoogle();
  const bus = createMemoryBus();
  const { deviceId: id } = bus.saved;
  const sync = new Sync({ bus, keys, google, openDrive: () => drive.files, name });
  return { id, sync, bus, keys, keyFile, google };
}
type TestComputer = Awaited<ReturnType<typeof createComputer>>;

let first: TestComputer;
let second: TestComputer;
const listNames = ({ sync }: TestComputer) =>
  sync
    .read()
    .computers.map(({ name }) => name)
    .sort();

beforeEach(async () => {
  drive = createMemoryFiles();
  [first, second] = await Promise.all([createComputer('Computer a'), createComputer('Computer b')]);
});
afterEach(() => {
  vi.restoreAllMocks();
});

async function connectBoth() {
  await first.sync.start(SECRET);
  await second.sync.join(await first.sync.writeRecoveryKey());
  await first.sync.check();
}

it('connects a second computer with the recovery key', async () => {
  expect(first.sync.read().status).toBe('off');
  await connectBoth();
  const { status, computers } = first.sync.read();
  expect(status).toBe('ready');
  expect(computers).toContainEqual({ id: first.id, name: 'Computer a', isThis: true });
  expect(computers).toContainEqual({ id: second.id, name: 'Computer b', isThis: false });
  expect(listNames(second)).toEqual(['Computer a', 'Computer b']);
  expect(second.google.signIn).toHaveBeenCalledWith(SECRET, expect.any(AbortSignal));
});

it('shows Google and the disk nothing that opens the data', async () => {
  await connectBoth();
  const key = await first.sync.writeRecoveryKey();
  const inDrive = JSON.stringify([...drive.saved.values()]);
  for (const text of [inDrive, first.keyFile.content ?? '']) {
    for (const hidden of [SECRET, 'pretend-refresh-token', key.split('.')[1] ?? '', 'Computer a']) {
      expect(text).not.toContain(hidden);
    }
  }
});

it('does not start again where data already is', async () => {
  await first.sync.start(SECRET);
  const before = [...drive.saved];
  await expect(second.sync.start(SECRET)).rejects.toThrow('sync_exists');
  expect(second.sync.read().status).toBe('off');
  expect([...drive.saved]).toEqual(before);
});

it('stays off when the recovery key or the Google account is wrong', async () => {
  await first.sync.start(SECRET);
  const key = await first.sync.writeRecoveryKey();
  await expect(second.sync.join(key.slice(1))).rejects.toThrow('bad_recovery_key');
  expect(second.google.signIn).not.toHaveBeenCalled();
  drive = createMemoryFiles();
  await expect(second.sync.join(key)).rejects.toThrow('sync_missing');
  await first.sync.leave();
  await first.sync.start(SECRET);
  await expect(second.sync.join(key)).rejects.toThrow('other_recovery_key');
  expect(second.sync.read().status).toBe('off');
});

it('gives everything a new key when a computer is removed', async () => {
  await connectBoth();
  const oldKey = await first.sync.writeRecoveryKey();
  await first.sync.removeComputer(second.id);
  expect(listNames(first)).toEqual(['Computer a']);
  await second.sync.check();
  expect(second.sync.read()).toEqual({ status: 'key_changed', computers: [] });
  await expect(second.sync.enterNewKey(oldKey)).rejects.toThrow('other_recovery_key');
  await expect(second.sync.removeComputer(first.id)).rejects.toThrow('other_recovery_key');
  await second.sync.enterNewKey(await first.sync.writeRecoveryKey());
  expect(listNames(second)).toEqual(['Computer a', 'Computer b']);
});

it('keeps the data open when removing a computer is interrupted', async () => {
  await connectBoth();
  const remove = vi
    .spyOn(drive.files, 'remove')
    .mockRejectedValueOnce(new Refusal('google_offline'));
  await expect(first.sync.removeComputer(second.id)).rejects.toThrow('google_offline');
  await first.sync.check();
  expect(listNames(first)).toEqual(['Computer a']);
  remove.mockRestore();
  vi.spyOn(drive.files, 'write').mockRejectedValueOnce(new Refusal('google_offline'));
  await second.sync.enterNewKey(await first.sync.writeRecoveryKey());
  await second.sync.check();
  await first.sync.check();
  expect(listNames(first)).toEqual(['Computer a', 'Computer b']);
});

it('keeps the old key when the new one never reached Google Drive', async () => {
  await connectBoth();
  vi.spyOn(drive.files, 'write').mockRejectedValueOnce(new Refusal('google_offline'));
  await expect(first.sync.removeComputer(second.id)).rejects.toThrow('google_offline');
  await first.sync.check();
  expect(listNames(first)).toEqual(['Computer a', 'Computer b']);
  await first.sync.removeComputer(second.id);
  expect(listNames(first)).toEqual(['Computer a']);
});

it('asks for a new sign-in and keeps the old one if the account is another', async () => {
  await first.sync.start(SECRET);
  first.google.getToken.mockRejectedValueOnce(new Refusal('google_signed_out'));
  await first.sync.check();
  expect(first.sync.read().status).toBe('signed_out');
  const right = drive;
  drive = createMemoryFiles();
  await expect(first.sync.signInAgain()).rejects.toThrow('sync_missing');
  drive = right;
  first.google.signIn.mockResolvedValueOnce('newer-token');
  await first.sync.signInAgain();
  expect(first.sync.read().status).toBe('ready');
  const access = expect.objectContaining({ refreshToken: 'newer-token' }) as unknown;
  expect(first.google.getToken).toHaveBeenLastCalledWith(access);
});

it('says when the files are gone or Google Drive does not answer', async () => {
  await first.sync.start(SECRET);
  first.google.getToken.mockRejectedValueOnce(new Refusal('google_offline'));
  await first.sync.check();
  expect(first.sync.read().status).toBe('offline');
  drive.saved.clear();
  await first.sync.check();
  expect(first.sync.read().status).toBe('missing');
});

it('needs the open Vault', async () => {
  await first.sync.start(SECRET);
  await first.keys.lock();
  expect(first.sync.read()).toEqual({ status: 'locked', computers: [] });
  await expect(first.sync.writeRecoveryKey()).rejects.toThrow('vault_locked');
  await expect(first.sync.start(SECRET)).rejects.toThrow('vault_locked');
});

it('leaves without touching the data of the others', async () => {
  await connectBoth();
  await second.sync.leave();
  expect(second.sync.read().status).toBe('off');
  await first.sync.check();
  expect(first.sync.read().status).toBe('ready');
  expect(listNames(first)).toEqual(['Computer a']);
});

it('ends a sign-in that the user cancels', async () => {
  first.google.signIn.mockImplementationOnce(
    (_secret, signal) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          reject(new Refusal('sign_in_stopped'));
        });
      }),
  );
  const starting = expect(first.sync.start(SECRET)).rejects.toThrow('sign_in_stopped');
  first.sync.cancelSignIn();
  await starting;
  expect(first.sync.read().status).toBe('off');
});
