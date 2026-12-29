import { z } from 'zod';
import { accountActionSchema, permissionLevelSchema } from './permission';

/** What agents may do with one account in one project. */
export const accountLevelsSchema = z.object({
  read_issues: permissionLevelSchema,
  create_issue: permissionLevelSchema,
  /** Projects from before this action was there have no level for it. */
  change_issue: permissionLevelSchema.default('deny'),
  open_pull_request: permissionLevelSchema,
});
export type AccountLevels = z.infer<typeof accountLevelsSchema>;

/** Reading changes nothing, so it does not ask. */
export const firstLevels: AccountLevels = {
  read_issues: 'auto',
  create_issue: 'ask',
  change_issue: 'ask',
  open_pull_request: 'ask',
};

/** A project that may use an account, and only for this repository. */
export interface Access {
  projectId: string;
  /** Such as `owner/name`. */
  repository: string;
  levels: AccountLevels;
}

export interface Account {
  id: string;
  service: 'github';
  /** How the user calls it. */
  name: string;
  /** Its name at the service. */
  login: string;
  access: Access[];
  /** An account can come from another computer, and its key only if the user wants that. */
  hasKey: boolean;
}

export const accountNameSchema = z.string().trim().min(1).max(60);
const accountRef = z.object({ accountId: z.string().min(1) });
const accessRef = accountRef.extend({ projectId: z.string().min(1) });
/** Without spaces or line breaks, because it becomes a part of a request. */
const tokenSchema = z
  .string()
  .trim()
  .regex(/^[\x21-\x7e]{1,500}$/);

export const accountRequests = {
  connectAccount: z.object({ name: accountNameSchema, token: tokenSchema }),
  replaceKey: accountRef.extend({ token: tokenSchema }),
  disconnectAccount: accountRef,
  allowAccount: accessRef,
  removeAccess: accessRef,
  setAccess: accessRef.extend({ action: accountActionSchema, level: permissionLevelSchema }),
};
