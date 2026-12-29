import { z } from 'zod';

/** What happens to the work when a project leaves this computer. */
export interface ReleaseCheck {
  /** How many tasks have work that is not at the remote yet. */
  unsent: number;
  /** The user has changes or commits of their own that are only here. */
  hasOwnWork: boolean;
}

/** What is missing before agents can go on here. */
export interface TakeCheck {
  /** Undefined if it could not be found out. */
  isSignedIn?: boolean | undefined;
  /** Accounts that this project uses and whose key is not on this computer. */
  missingKeys: string[];
}

const projectRef = z.object({ projectId: z.string().min(1) });

export const moveRequests = {
  checkRelease: projectRef,
  releaseProject: projectRef,
  checkTake: projectRef,
  takeProject: projectRef.extend({ folder: z.string().min(1) }),
};
