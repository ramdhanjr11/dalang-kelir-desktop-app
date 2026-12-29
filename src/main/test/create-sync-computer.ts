import { Sync, type CloudFiles } from '../modules/sync';
import { Accounts, KeyStore } from '../modules/vault';
import { createMemoryBus } from './create-memory-bus';
import { createMemoryKeyFile } from './create-memory-key-file';
import { createPretendGitHub } from './create-pretend-github';
import { createPretendGoogle } from './create-pretend-google';

/** A computer with an open Vault. Those with the same files can be connected to each other. */
export async function createSyncComputer(name: string, getFiles: () => CloudFiles) {
  const keyFile = createMemoryKeyFile();
  const keys = new KeyStore(keyFile);
  await keys.create('a pretend password');
  const google = createPretendGoogle();
  const bus = createMemoryBus();
  const github = createPretendGitHub();
  const findRemote = () => Promise.resolve(undefined);
  const accounts = new Accounts({ bus, keys, github, findRemote });
  const sync = new Sync({ bus, keys, accounts, google, openDrive: getFiles, name });
  return { id: bus.saved.deviceId, sync, bus, keys, accounts, keyFile, google };
}
export type TestComputer = Awaited<ReturnType<typeof createSyncComputer>>;
