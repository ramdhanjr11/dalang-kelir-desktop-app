import { z } from 'zod';
import type { Account } from './account';

/**
 * Anyone with a stolen file can keep guessing, so what it protects is only as safe as the
 * password.
 */
export const SHORTEST_PASSWORD = 12;
export const newPasswordSchema = z.string().min(SHORTEST_PASSWORD).max(200);
export const passwordSchema = z.string().min(1).max(200);

/** `unreadable`: there is a file, but this user account cannot open it. */
export type VaultStatus = 'empty' | 'locked' | 'open' | 'unreadable';

export interface Vault {
  status: VaultStatus;
  accounts: Account[];
}
