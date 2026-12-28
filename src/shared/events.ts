import { z } from 'zod';
import { prioritySchema, taskSourceSchema, taskStatusSchema } from './board';

/**
 * What can happen in a project. Stored events are never edited, so a changed payload gets a
 * new version here and the old one stays readable.
 */
export const eventContentSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('project.added'),
    version: z.literal(1),
    payload: z.object({ name: z.string().min(1), folder: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('task.added'),
    version: z.literal(1),
    payload: z.object({
      taskId: z.string().min(1),
      title: z.string().min(1),
      description: z.string(),
      status: taskStatusSchema.extract(['issue', 'todo']),
      priority: prioritySchema,
      source: taskSourceSchema,
      waitsFor: z.string().optional(),
    }),
  }),
  z.object({
    type: z.literal('task.moved'),
    version: z.literal(1),
    payload: z.object({ taskId: z.string().min(1), from: taskStatusSchema, to: taskStatusSchema }),
  }),
  z.object({
    type: z.literal('task.prioritized'),
    version: z.literal(1),
    payload: z.object({ taskId: z.string().min(1), priority: prioritySchema }),
  }),
  z.object({
    type: z.literal('task.placed'),
    version: z.literal(1),
    payload: z.object({ taskId: z.string().min(1), position: z.number() }),
  }),
]);
export type EventContent = z.infer<typeof eventContentSchema>;

export type NewEvent = EventContent & { projectId: string };

/** An event as it is stored. Ids sort in the order the events happened. */
export type AppEvent = NewEvent & { id: string; deviceId: string; createdAt: string };
