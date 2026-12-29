import type { accountRequests } from '../../shared/account';
import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

type VaultRequest = 'getVault' | 'createVault' | 'unlockVault' | 'lockVault' | 'startVaultOver';
const done = () => null;

/** No request ever returns a key. */
export function createVaultHandlers({
  keys,
  accounts,
  projects,
}: Dependencies): Pick<Handlers, VaultRequest | keyof typeof accountRequests> {
  return {
    getVault: async () => ({ status: await keys.readStatus(), accounts: accounts.list() }),
    createVault: ({ password }) => keys.create(password).then(done),
    unlockVault: ({ password }) => keys.unlock(password).then(done),
    lockVault: () => keys.lock().then(done),
    startVaultOver: () => accounts.startOver().then(done),
    connectAccount: ({ name, token, ...at }) => accounts.connect(name, token, at).then(done),
    replaceKey: ({ accountId, token }) => accounts.replaceKey(accountId, token).then(done),
    disconnectAccount: ({ accountId }) => accounts.disconnect(accountId).then(done),
    allowAccount: (ref) => {
      projects.checkHere(ref.projectId);
      return accounts.allow(ref, projects.get(ref.projectId).folder).then(done);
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
