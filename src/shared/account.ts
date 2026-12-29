import { z } from 'zod';
import {
  accountActionSchema,
  permissionLevelSchema,
  type AccountAction,
  type PermissionLevel,
} from './permission';

export const serviceSchema = z.enum(['github', 'gitlab', 'other']);
export type Service = z.infer<typeof serviceSchema>;

/** How a key is sent: as a token, or as an id and a secret with a colon between them. */
export const signInSchemeSchema = z.enum(['bearer', 'basic']);
export type SignInScheme = z.infer<typeof signInSchemeSchema>;

const hostActions = ['read_issues', 'create_issue', 'change_issue', 'open_pull_request'] as const;

/** What each service can really do. */
export const serviceActions: Record<Service, readonly AccountAction[]> = {
  github: hostActions,
  gitlab: hostActions,
  other: ['read_service', 'change_service'],
};

/** What a user may choose. A free request can change or delete anything, so it always asks. */
export const levelsFor = (action: AccountAction): readonly PermissionLevel[] =>
  action === 'change_service' ? ['deny', 'ask'] : permissionLevelSchema.options;

/** Projects from before an action was there have no level for it. */
const laterLevel = permissionLevelSchema.default('deny');

/** What agents may do with one account in one project. */
export const accountLevelsSchema = z.object({
  read_issues: permissionLevelSchema,
  create_issue: permissionLevelSchema,
  change_issue: laterLevel,
  open_pull_request: permissionLevelSchema,
  read_service: laterLevel,
  change_service: laterLevel,
});
export type AccountLevels = z.infer<typeof accountLevelsSchema>;

/** Reading issues changes nothing, so it does not ask. */
export function firstLevels(service: Service): AccountLevels {
  const level = (action: AccountAction, first: PermissionLevel) =>
    serviceActions[service].includes(action) ? first : 'deny';
  return {
    read_issues: level('read_issues', 'auto'),
    create_issue: level('create_issue', 'ask'),
    change_issue: level('change_issue', 'ask'),
    open_pull_request: level('open_pull_request', 'ask'),
    read_service: level('read_service', 'ask'),
    change_service: level('change_service', 'ask'),
  };
}

/** A project that may use an account, and only there. */
export interface Access {
  projectId: string;
  /** Such as `owner/name`. For another service, its address. */
  repository: string;
  levels: AccountLevels;
}

export interface Account {
  id: string;
  service: Service;
  /** Where the service is. */
  address: string;
  scheme: SignInScheme;
  /** How the user calls it. */
  name: string;
  /** Its name at the service. */
  login: string;
  access: Access[];
  /** An account can come from another computer, and its key only if the user wants that. */
  hasKey: boolean;
}

export const defaultAddresses = { github: 'https://github.com', gitlab: 'https://gitlab.com' };

export const accountNameSchema = z.string().trim().min(1).max(60);

/** Only `https`, because a key is sent there. */
export const serviceAddressSchema = z
  .string()
  .trim()
  .max(300)
  .refine((text) => {
    if (!/^https:\/\/[^\s\\]+$/i.test(text) || !URL.canParse(text)) return false;
    const { username, password, search, hash } = new URL(text);
    return !(username || password || search || hash);
  })
  .transform((text) => new URL(text).href.replace(/\/+$/, ''));

const accountRef = z.object({ accountId: z.string().min(1) });
const accessRef = accountRef.extend({ projectId: z.string().min(1) });
/** Without spaces or line breaks, because it becomes a part of a request. */
const tokenSchema = z
  .string()
  .trim()
  .regex(/^[\x21-\x7e]{1,500}$/);

const newAccount = { name: accountNameSchema, token: tokenSchema };

export const accountRequests = {
  connectAccount: z.discriminatedUnion('service', [
    z.object({ ...newAccount, service: z.literal('github') }),
    z.object({
      ...newAccount,
      service: z.literal('gitlab'),
      /** A GitLab of its own is at the start of an address, never in a folder. */
      address: serviceAddressSchema.refine((address) => new URL(address).pathname === '/'),
    }),
    z.object({
      ...newAccount,
      service: z.literal('other'),
      address: serviceAddressSchema,
      scheme: signInSchemeSchema,
    }),
  ]),
  replaceKey: accountRef.extend({ token: tokenSchema }),
  disconnectAccount: accountRef,
  allowAccount: accessRef,
  removeAccess: accessRef,
  setAccess: accessRef.extend({ action: accountActionSchema, level: permissionLevelSchema }),
};
