import { z } from 'zod';
import { permissionsSchema, type ActionKind, type PermissionLevel } from './permission';
import { rulesSchema } from './rules';
import { repeatPlanSchema } from './schedule';

/** A backup is only as safe as its password, because anyone with the file can keep guessing. */
export const SHORTEST_PASSWORD = 12;

const settingsSchema = z.object({
  rules: rulesSchema,
  permissions: permissionsSchema,
  /** Other schedules belong to one task, and tasks are not in the file. */
  repeats: z.array(repeatPlanSchema),
});
export type ProjectSettings = z.infer<typeof settingsSchema>;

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

/** What is in a backup, compared with this computer. */
export interface BackupPreview {
  createdAt: string;
  computer: string;
  projects: BackupProject[];
}

export const importSchema = z.object({
  /** Replacing also changes the settings of projects that are already here. */
  mode: z.enum(['add', 'replace']),
  /** Other folders for new projects, by the id of the project in the backup. */
  folders: z.record(z.string(), z.string().min(1)),
});
export type ImportChoice = z.infer<typeof importSchema>;
