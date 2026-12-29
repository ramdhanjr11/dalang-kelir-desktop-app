import { NO_PROJECT } from '../../shared/account-events';
import type { syncRequests } from '../../shared/sync';
import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

const done = () => null;

/** The recovery key goes to the clipboard and never to the page. */
export function createSyncHandlers({
  sync,
  bus,
  board,
  projects,
  copyText,
}: Dependencies): Pick<Handlers, keyof typeof syncRequests> {
  return {
    getSync: () => sync.read(),
    checkSync: () => sync.check().then(done),
    startSync: ({ secret }) => sync.start(secret).then(done),
    joinSync: ({ recoveryKey }) => sync.join(recoveryKey).then(done),
    signInAgain: () => sync.signInAgain().then(done),
    cancelSignIn: () => {
      sync.cancelSignIn();
      return null;
    },
    enterNewKey: ({ recoveryKey }) => sync.enterNewKey(recoveryKey).then(done),
    copyRecoveryKey: () => sync.writeRecoveryKey().then(copyText).then(done),
    shareKeys: ({ isOn }) => sync.shareKeys(isOn).then(done),
    getConflicts: () =>
      sync.notes.listConflicts().map(({ projectId, taskId, about, usedFrom }) => ({
        about,
        usedFrom,
        projectName: projects.listAll().find(({ id }) => id === projectId)?.name ?? '?',
        ...(taskId && { taskTitle: board.findTitle({ projectId, taskId }) ?? '?' }),
      })),
    hideConflicts: () => {
      bus.record({ type: 'conflict.seen', version: 1, projectId: NO_PROJECT, payload: {} });
      return null;
    },
    removeComputer: ({ computerId }) => sync.removeComputer(computerId).then(done),
    leaveSync: () => sync.leave().then(done),
  };
}
