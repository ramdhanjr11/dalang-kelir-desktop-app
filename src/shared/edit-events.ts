import { z } from 'zod';

const taskId = z.string().min(1);

/** Corrections of what was added before. Nothing is ever taken out of the log. */
export const editEvents = [
  z.object({
    type: z.literal('task.edited'),
    version: z.literal(1),
    payload: z.object({ taskId, title: z.string().min(1), description: z.string() }),
  }),
  z.object({
    type: z.literal('task.removed'),
    version: z.literal(1),
    payload: z.object({ taskId }),
  }),
  z.object({
    type: z.literal('task.restored'),
    version: z.literal(1),
    payload: z.object({ taskId }),
  }),
  z.object({
    type: z.literal('project.renamed'),
    version: z.literal(1),
    payload: z.object({ name: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('project.folder_changed'),
    version: z.literal(1),
    payload: z.object({ folder: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('project.archived'),
    version: z.literal(1),
    payload: z.object({ isArchived: z.boolean() }),
  }),
] as const;
