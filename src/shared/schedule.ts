import { z } from 'zod';

const id = z.string().min(1);

/** Every time, a new task is made. */
export const repeatPlanSchema = z.object({
  kind: z.literal('repeat'),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(20_000),
  /** 0 is Sunday. */
  days: z.array(z.int().min(0).max(6)).min(1).max(7),
  /** On the clock of this computer, such as 08:30. */
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});

export const planSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('once'), taskId: id, at: z.iso.datetime() }),
  repeatPlanSchema,
  z.object({ kind: z.literal('after'), taskId: id, afterTaskId: id }),
]);
export type Plan = z.infer<typeof planSchema>;

/** Why a schedule that is due has not started its task. */
export const waitReasonSchema = z.enum([
  // These pass by themselves, and then the task starts.
  'limit_reached',
  'daily_limit',
  'waits_for_other',
  'still_busy',
  // These need the user.
  'missed',
  'held',
  'other_removed',
  'not_allowed',
  'no_repository',
  'failed',
]);
export type WaitReason = z.infer<typeof waitReasonSchema>;

const passing: readonly WaitReason[] = [
  'limit_reached',
  'daily_limit',
  'waits_for_other',
  'still_busy',
];
export const doesPass = (reason: WaitReason): boolean => passing.includes(reason);

export interface Schedule {
  id: string;
  plan: Plan;
  title: string;
  /** The title of the task it starts after. */
  afterTitle?: string;
  nextAt?: string;
  waiting?: { reason: WaitReason; dueAt: string };
}
