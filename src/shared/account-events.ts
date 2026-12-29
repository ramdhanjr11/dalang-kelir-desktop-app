import { z } from 'zod';
import { accountLevelsSchema, serviceSchema, signInSchemeSchema } from './account';
import { accountActionSchema, permissionLevelSchema } from './permission';

const accountId = z.string().min(1);

/** The project of an event about an account itself, because it belongs to no single one. */
export const NO_PROJECT = 'app';

/** Events about accounts. A key is never part of them. */
export const accountEvents = [
  z.object({
    type: z.literal('account.connected'),
    version: z.literal(1),
    payload: z.object({
      accountId,
      service: serviceSchema,
      /** Missing for GitHub, and for accounts from before there were other services. */
      address: z.string().optional(),
      scheme: signInSchemeSchema.optional(),
      name: z.string().min(1),
      login: z.string().min(1),
    }),
  }),
  z.object({
    type: z.literal('account.disconnected'),
    version: z.literal(1),
    payload: z.object({ accountId }),
  }),
  z.object({
    type: z.literal('account.allowed'),
    version: z.literal(1),
    /** The repository stays fixed, also when the address in the project changes later. */
    payload: z.object({
      accountId,
      repository: z.string().min(1),
      levels: accountLevelsSchema,
    }),
  }),
  z.object({
    type: z.literal('account.access_removed'),
    version: z.literal(1),
    payload: z.object({ accountId }),
  }),
  z.object({
    type: z.literal('account.level_set'),
    version: z.literal(1),
    payload: z.object({ accountId, action: accountActionSchema, level: permissionLevelSchema }),
  }),
] as const;
