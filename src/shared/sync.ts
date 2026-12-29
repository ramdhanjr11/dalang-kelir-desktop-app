import { z } from 'zod';

/**
 * `locked`: the Vault is locked. `key_changed`: another computer made a new recovery key.
 * `outdated`: another computer has a newer app, so not everything can be read here.
 * `missing`: the files are gone from Google Drive. `offline`: Google Drive did not answer.
 */
export type SyncStatus =
  | 'locked'
  | 'off'
  | 'checking'
  | 'ready'
  | 'outdated'
  | 'signed_out'
  | 'key_changed'
  | 'missing'
  | 'offline';

export interface Computer {
  id: string;
  name: string;
  isThis: boolean;
}

export interface SyncState {
  status: SyncStatus;
  /** Only known while the data can be read. */
  computers: Computer[];
  /** When this computer last had everything. */
  syncedAt?: string | undefined;
  /** Whether this computer shares the keys of accounts. */
  sharesKeys?: boolean;
}

/** Something that was changed on two computers at once. */
export interface Conflict {
  about: 'priority' | 'rules' | 'permissions';
  projectName: string;
  taskTitle?: string | undefined;
  /** The computer with the change that is in use. */
  usedFrom: string;
}

const recoveryKey = z.object({ recoveryKey: z.string().trim().min(1).max(1_000) });

/** Recovery keys come in but never go out to the UI. */
export const syncRequests = {
  getSync: z.undefined(),
  /** Asks Google Drive how things are now. */
  checkSync: z.undefined(),
  startSync: z.object({ secret: z.string().trim().min(1).max(200) }),
  joinSync: recoveryKey,
  signInAgain: z.undefined(),
  cancelSignIn: z.undefined(),
  enterNewKey: recoveryKey,
  copyRecoveryKey: z.undefined(),
  shareKeys: z.object({ isOn: z.boolean() }),
  getConflicts: z.undefined(),
  hideConflicts: z.undefined(),
  removeComputer: z.object({ computerId: z.string().min(1) }),
  leaveSync: z.undefined(),
};
