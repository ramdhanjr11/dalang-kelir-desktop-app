import { z } from 'zod';

/** Events about the computers of one user. */
export const syncEvents = [
  z.object({
    type: z.literal('computer.named'),
    version: z.literal(1),
    /** The computer is the one that saved the event. */
    payload: z.object({ name: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('conflict.found'),
    version: z.literal(1),
    /** The same thing was changed on two computers that did not know of each other yet. */
    payload: z.object({
      about: z.enum(['priority', 'rules', 'permissions']),
      taskId: z.string().min(1).optional(),
      /** The computer with the later change, which is the one in use. */
      usedFrom: z.string().min(1),
    }),
  }),
  z.object({
    type: z.literal('conflict.seen'),
    version: z.literal(1),
    /** The user has read every conflict up to here. */
    payload: z.object({}),
  }),
] as const;
