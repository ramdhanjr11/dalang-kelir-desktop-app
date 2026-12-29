import { z } from 'zod';
import { daySchema } from './report';
import { reportLanguageSchema, reportPointsSchema } from './report-text';
import { rulesSchema } from './rules';
import { planSchema, waitReasonSchema } from './schedule';

const taskId = z.string().min(1);
const scheduleId = z.string().min(1);

/** Events about rules, schedules and reports. */
export const planningEvents = [
  z.object({
    type: z.literal('rules.set'),
    version: z.literal(1),
    payload: z.object({ rules: rulesSchema }),
  }),
  z.object({
    type: z.literal('schedule.added'),
    version: z.literal(1),
    payload: z.object({ scheduleId, plan: planSchema }),
  }),
  z.object({
    type: z.literal('schedule.waited'),
    version: z.literal(1),
    /** It came due, but its task has not started. */
    payload: z.object({
      scheduleId,
      dueAt: z.iso.datetime(),
      reason: waitReasonSchema,
      taskId: taskId.optional(),
    }),
  }),
  z.object({
    type: z.literal('schedule.handled'),
    version: z.literal(1),
    /** It started its task, or the user let this time pass. */
    payload: z.object({ scheduleId, taskId: taskId.optional() }),
  }),
  z.object({
    type: z.literal('schedule.removed'),
    version: z.literal(1),
    payload: z.object({ scheduleId }),
  }),
  z.object({
    type: z.literal('report.work_added'),
    version: z.literal(1),
    /** Something the user did without the app. */
    payload: z.object({ workId: z.string().min(1), day: daySchema, text: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('report.line_left_out'),
    version: z.literal(1),
    payload: z.object({ day: daySchema, lineId: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('report.written'),
    version: z.literal(1),
    /** By Dalang, from what was saved. */
    payload: z.object({
      day: daySchema,
      language: reportLanguageSchema,
      points: reportPointsSchema,
      costUsd: z.number().nonnegative(),
    }),
  }),
  z.object({
    type: z.literal('report.edited'),
    version: z.literal(1),
    /** The user's own version. Empty for the simple list. */
    payload: z.object({ day: daySchema, language: reportLanguageSchema, text: z.string() }),
  }),
  z.object({
    type: z.literal('report.restored'),
    version: z.literal(1),
    /** Shows every line of the day again. */
    payload: z.object({ day: daySchema }),
  }),
] as const;
