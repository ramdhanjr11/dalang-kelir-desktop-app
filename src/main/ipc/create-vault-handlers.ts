import type { z } from 'zod';
import type { accountRequests } from '../../shared/account';
import { writeServerAddress, type Server } from '../../shared/server';
import {
  readFingerprint,
  ServiceError,
  writeServerKey,
  type Accounts,
  type Services,
} from '../modules/vault';
import { Refusal } from '../refusal';
import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

type VaultRequest = 'getVault' | 'createVault' | 'unlockVault' | 'lockVault' | 'startVaultOver';
const done = () => null;

function connect(accounts: Accounts, input: z.infer<typeof accountRequests.connectAccount>) {
  if (input.service !== 'ssh') {
    const { name, token, ...at } = input;
    return accounts.connect(name, token, at);
  }
  const { name, server, service, ...key } = input;
  const address = writeServerAddress(server);
  return accounts.connect(name, writeServerKey(key), { service, address });
}

async function readHostKey({ ssh }: Services, server: Server): Promise<string> {
  try {
    return await ssh.readHostKey(server);
  } catch (error) {
    throw error instanceof ServiceError ? new Refusal('no_connection') : error;
  }
}

/** No request ever returns a key. */
export function createVaultHandlers({
  keys,
  accounts,
  projects,
  services,
  chooseKeyFile,
}: Dependencies): Pick<Handlers, VaultRequest | keyof typeof accountRequests> {
  return {
    getVault: async () => ({ status: await keys.readStatus(), accounts: accounts.list() }),
    createVault: ({ password }) => keys.create(password).then(done),
    unlockVault: ({ password }) => keys.unlock(password).then(done),
    lockVault: () => keys.lock().then(done),
    startVaultOver: () => accounts.startOver().then(done),
    connectAccount: (input) => connect(accounts, input).then(done),
    checkServer: async (server) => {
      const hostKey = await readHostKey(services, server);
      return { hostKey, fingerprint: readFingerprint(hostKey) };
    },
    chooseKeyFile,
    replaceServerKey: ({ accountId, ...key }) =>
      accounts.replaceKey(accountId, writeServerKey(key)).then(done),
    replaceKey: ({ accountId, token }) => accounts.replaceKey(accountId, token).then(done),
    disconnectAccount: ({ accountId }) => accounts.disconnect(accountId).then(done),
    allowAccount: ({ folder, ...ref }) => {
      projects.checkHere(ref.projectId);
      return accounts.allow(ref, projects.get(ref.projectId).folder, folder).then(done);
    },
    removeAccess: (ref) => {
      accounts.removeAccess(ref);
      return null;
    },
    setAccess: ({ action, level, ...ref }) => {
      accounts.setLevel(ref, action, level);
      return null;
    },
  };
}
