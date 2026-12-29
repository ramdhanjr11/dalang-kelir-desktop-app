import { Sync, type CloudFiles } from '../modules/sync';
import { Accounts, KeyStore } from '../modules/vault';
import { createMemoryBus } from './create-memory-bus';
import { createMemoryKeyFile } from './create-memory-key-file';
import { createPretendServices } from './create-pretend-services';
import { createPretendGoogle } from './create-pretend-google';

/** A computer with an open Vault. Those with the same files can be connected to each other. */
export async function createSyncComputer(name: string, getFiles: () => CloudFiles) {
  const keyFile = createMemoryKeyFile();
  const keys = new KeyStore(keyFile);
  await keys.create('a pretend password');
  const google = createPretendGoogle();
  const bus = createMemoryBus();
  const services = createPretendServices();
  const findRemote = () => Promise.resolve(undefined);
  const accounts = new Accounts({ bus, keys, services, findRemote });
  const sync = new Sync({ bus, keys, accounts, google, openDrive: getFiles, name });
  return { id: bus.saved.deviceId, sync, bus, keys, accounts, keyFile, google };
}
export type TestComputer = Awaited<ReturnType<typeof createSyncComputer>>;
