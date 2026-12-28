import { z } from 'zod';

/** What an agent can ask for. Every kind has its own permission in every project. */
export const actionKindSchema = z.enum(['push', 'command', 'delete']);
export type ActionKind = z.infer<typeof actionKindSchema>;

export const permissionLevelSchema = z.enum(['deny', 'ask', 'auto']);
export type PermissionLevel = z.infer<typeof permissionLevelSchema>;

export type Permissions = Record<ActionKind, PermissionLevel>;

/** What a user may choose. A command can do anything, so it is never automatic. */
export const allowedLevels: Record<ActionKind, readonly PermissionLevel[]> = {
  push: ['deny', 'ask', 'auto'],
  command: ['deny', 'ask'],
  delete: ['deny', 'ask'],
};

/** One exact action, as the user sees it and as it is logged. */
export const actionSchema = z.object({
  id: z.string().min(1),
  kind: actionKindSchema,
  /** Where it has an effect, such as a repository or a folder. */
  target: z.string(),
  /** Exactly what runs. */
  command: z.string().min(1),
  /** Why the agent wants it, in its own words. */
  reason: z.string(),
});
export type Action = z.infer<typeof actionSchema>;

export const decisionSchema = z.enum(['approved', 'denied', 'automatic', 'blocked', 'cancelled']);
export type Decision = z.infer<typeof decisionSchema>;
