import { z } from 'zod';

/**
 * `locked`: the Vault is locked. `key_changed`: another computer made a new recovery key.
 * `missing`: the files are gone from Google Drive. `offline`: Google Drive did not answer.
 */
export type SyncStatus =
  'locked' | 'off' | 'checking' | 'ready' | 'signed_out' | 'key_changed' | 'missing' | 'offline';

export interface Computer {
  id: string;
  name: string;
  isThis: boolean;
}

export interface SyncState {
  status: SyncStatus;
  /** Empty unless the status is `ready`. */
  computers: Computer[];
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
  removeComputer: z.object({ computerId: z.string().min(1) }),
  leaveSync: z.undefined(),
};
