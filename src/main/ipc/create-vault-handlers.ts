import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

/** No request ever returns a key. */
export function createVaultHandlers({
  keys,
}: Dependencies): Pick<
  Handlers,
  'getVault' | 'createVault' | 'unlockVault' | 'lockVault' | 'startVaultOver'
> {
  const done = () => null;
  return {
    getVault: async () => ({ status: await keys.readStatus() }),
    createVault: ({ password }) => keys.create(password).then(done),
    unlockVault: ({ password }) => keys.unlock(password).then(done),
    lockVault: () => keys.lock().then(done),
    startVaultOver: () => keys.startOver().then(done),
  };
}
