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
  z.object({
    type: z.literal('project.released'),
    version: z.literal(1),
    /** Its agents run nowhere until a computer takes it. The tasks are those that were pushed. */
    payload: z.object({ sent: z.array(z.string().min(1)) }),
  }),
  z.object({
    type: z.literal('project.taken'),
    version: z.literal(1),
    /** From now on its agents run on the computer that saved the event, in this folder. */
    payload: z.object({ folder: z.string().min(1) }),
  }),
] as const;
