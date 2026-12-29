import {
  accountNameSchema,
  serviceAddressSchema,
  serviceSchema,
  signInSchemeSchema,
  tokenSchema,
} from './account';
import { z } from 'zod';
import { permissionsSchema, type ActionKind, type PermissionLevel } from './permission';
import { rulesSchema } from './rules';
import { repeatPlanSchema } from './schedule';

const settingsSchema = z.object({
  rules: rulesSchema,
  permissions: permissionsSchema,
  /** Other schedules belong to one task, and tasks are not in the file. */
  repeats: z.array(repeatPlanSchema),
});
export type ProjectSettings = z.infer<typeof settingsSchema>;

const savedAccountSchema = z.object({
  id: z.string().min(1),
  /** A server over SSH is never in a backup. */
  service: serviceSchema.exclude(['ssh']),
  address: serviceAddressSchema,
  scheme: signInSchemeSchema,
  name: accountNameSchema,
  login: z.string().min(1),
  key: tokenSchema,
});
export type SavedAccount = z.infer<typeof savedAccountSchema>;

/** Whether an account is here, and with its key. */
export type AccountState = 'new' | 'needs_key' | 'has_key';

export const backupSchema = z.object({
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  computer: z.string(),
  projects: z.array(
    settingsSchema.extend({
      id: z.string().min(1),
      name: z.string().trim().min(1).max(60),
      folder: z.string().min(1),
    }),
  ),
  /** Only there when the user chose to include the keys. */
  accounts: z.array(savedAccountSchema).optional(),
});
export type Backup = z.infer<typeof backupSchema>;

export type BackupChange =
  | { kind: 'rules' }
  | { kind: 'permission'; action: ActionKind; from: PermissionLevel; to: PermissionLevel }
  | { kind: 'schedules'; added: number; removed: number };

export interface BackupProject {
  id: string;
  name: string;
  folder: string;
  isNew: boolean;
  /** Whether its folder exists on this computer. */
  hasFolder: boolean;
  /** What is different from this computer, or from a project without any settings. */
  changes: BackupChange[];
}

export type BackupAccount = Pick<SavedAccount, 'id' | 'service' | 'name' | 'login'> & {
  state: AccountState;
};

/** What is in a backup, compared with this computer. */
export interface BackupPreview {
  createdAt: string;
  computer: string;
  projects: BackupProject[];
  /** Without their keys. */
  accounts: BackupAccount[];
}

export const importSchema = z.object({
  /** Replacing also changes the settings of projects that are already here. */
  mode: z.enum(['add', 'replace']),
  /** Other folders for new projects, by the id of the project in the backup. */
  folders: z.record(z.string(), z.string().min(1)),
  hasKeys: z.boolean(),
});
export type ImportChoice = z.infer<typeof importSchema>;
