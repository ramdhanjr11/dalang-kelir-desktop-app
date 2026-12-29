import { z } from 'zod';

/** What an agent can ask for. Every kind has its own permission in every project. */
export const actionKindSchema = z.enum(['push', 'command', 'delete']);
export type ActionKind = z.infer<typeof actionKindSchema>;

/** What an agent can ask for with an account. Every project has its own permissions for it. */
export const accountActionSchema = z.enum([
  'read_issues',
  'create_issue',
  'change_issue',
  'open_pull_request',
  'read_service',
  'change_service',
  'read_server',
  'run_on_server',
]);
export type AccountAction = z.infer<typeof accountActionSchema>;

export const permissionLevelSchema = z.enum(['deny', 'ask', 'auto']);
export type PermissionLevel = z.infer<typeof permissionLevelSchema>;

/** What a user may choose. A command can do anything, so it is never automatic. */
export const allowedLevels: Record<ActionKind, readonly PermissionLevel[]> = {
  push: ['deny', 'ask', 'auto'],
  command: ['deny', 'ask'],
  delete: ['deny', 'ask'],
};

const levelOf = (action: ActionKind) =>
  permissionLevelSchema.refine((level) => allowedLevels[action].includes(level));
export const permissionsSchema = z.object({
  push: levelOf('push'),
  command: levelOf('command'),
  delete: levelOf('delete'),
});
export type Permissions = z.infer<typeof permissionsSchema>;

/** One exact action, as the user sees it and as it is logged. */
export const actionSchema = z.object({
  id: z.string().min(1),
  kind: z.enum([...actionKindSchema.options, ...accountActionSchema.options]),
  /** Only for what is done with an account. */
  accountId: z.string().min(1).optional(),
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
