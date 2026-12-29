import { z } from 'zod';
import { agentFailureSchema, agentStopSchema, answerOptionSchema } from './agent';
import {
  actionKindSchema,
  actionSchema,
  decisionSchema,
  permissionLevelSchema,
} from './permission';
import { prioritySchema, taskSourceSchema, taskStatusSchema } from './board';
import { planningEvents } from './planning-events';

const taskId = z.string().min(1);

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
    type: z.literal('project.pinned'),
    version: z.literal(1),
    payload: z.object({ isPinned: z.boolean() }),
  }),
  z.object({
    type: z.literal('task.added'),
    version: z.literal(1),
    payload: z.object({
      taskId,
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
    payload: z.object({ taskId, from: taskStatusSchema, to: taskStatusSchema }),
  }),
  z.object({
    type: z.literal('task.prioritized'),
    version: z.literal(1),
    payload: z.object({ taskId, priority: prioritySchema }),
  }),
  z.object({
    type: z.literal('task.placed'),
    version: z.literal(1),
    payload: z.object({ taskId, position: z.number() }),
  }),
  z.object({
    type: z.literal('agent.assigned'),
    version: z.literal(1),
    payload: z.object({ taskId, agent: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('agent.model_chosen'),
    version: z.literal(1),
    payload: z.object({ taskId, model: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('agent.planned'),
    version: z.literal(1),
    payload: z.object({ taskId, steps: z.array(z.string().min(1)).min(1) }),
  }),
  z.object({
    type: z.literal('agent.session_started'),
    version: z.literal(1),
    payload: z.object({ taskId, sessionId: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('agent.told'),
    version: z.literal(1),
    /** What the user or Dalang wrote to the agent. */
    payload: z.object({ taskId, text: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('agent.handed_over'),
    version: z.literal(1),
    /** A new session goes on with this model and summary. */
    payload: z.object({ taskId, model: z.string().min(1), summary: z.string() }),
  }),
  z.object({
    type: z.literal('agent.said'),
    version: z.literal(1),
    payload: z.object({ taskId, text: z.string() }),
  }),
  z.object({
    type: z.literal('agent.used_tool'),
    version: z.literal(1),
    payload: z.object({ taskId, tool: z.string(), detail: z.string() }),
  }),
  z.object({
    type: z.literal('agent.progressed'),
    version: z.literal(1),
    payload: z.object({ taskId, done: z.int().nonnegative(), total: z.int().positive() }),
  }),
  z.object({
    type: z.literal('agent.reported'),
    version: z.literal(1),
    /** For the daily report: what was done and what the result is. */
    payload: z.object({ taskId, did: z.string().min(1), result: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('agent.cost'),
    version: z.literal(1),
    /** The total since the agent was last started. */
    payload: z.object({ taskId, costUsd: z.number().nonnegative() }),
  }),
  z.object({
    type: z.literal('agent.asked'),
    version: z.literal(1),
    /** The answers to choose from. The question itself is saved when the agent stops. */
    payload: z.object({ taskId, options: z.array(answerOptionSchema).min(1) }),
  }),
  z.object({
    type: z.literal('agent.stopped'),
    version: z.literal(1),
    payload: z.object({ taskId, stop: agentStopSchema }),
  }),
  ...planningEvents,
  z.object({
    type: z.literal('permission.set'),
    version: z.literal(1),
    payload: z.object({ action: actionKindSchema, level: permissionLevelSchema }),
  }),
  z.object({
    type: z.literal('action.requested'),
    version: z.literal(1),
    payload: z.object({ taskId, agent: z.string(), action: actionSchema }),
  }),
  z.object({
    type: z.literal('action.decided'),
    version: z.literal(1),
    payload: z.object({
      taskId,
      actionId: z.string().min(1),
      decision: decisionSchema,
      by: z.enum(['you', 'rule', 'app']),
      /** What the user wants instead. */
      message: z.string().optional(),
    }),
  }),
  z.object({
    type: z.literal('action.finished'),
    version: z.literal(1),
    payload: z.object({
      taskId,
      actionId: z.string().min(1),
      isOk: z.boolean(),
      result: z.string(),
    }),
  }),
  z.object({
    type: z.literal('chat.you_said'),
    version: z.literal(1),
    payload: z.object({ text: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('chat.dalang_said'),
    version: z.literal(1),
    payload: z.object({ text: z.string() }),
  }),
  z.object({
    type: z.literal('chat.you_stopped'),
    version: z.literal(1),
    /** What Dalang had written until then. */
    payload: z.object({ text: z.string() }),
  }),
  z.object({
    type: z.literal('chat.dalang_did'),
    version: z.literal(1),
    payload: z.object({ tool: z.string().min(1), detail: z.string() }),
  }),
  z.object({
    type: z.literal('chat.model_chosen'),
    version: z.literal(1),
    /** Recorded every time a session is opened. */
    payload: z.object({ model: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('chat.session_started'),
    version: z.literal(1),
    payload: z.object({ sessionId: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('chat.handed_over'),
    version: z.literal(1),
    /** The next message opens a new session. */
    payload: z.object({}),
  }),
  z.object({
    type: z.literal('chat.turn_ended'),
    version: z.literal(1),
    /** The total since the session was last opened. */
    payload: z.object({ costUsd: z.number().nonnegative() }),
  }),
  z.object({
    type: z.literal('chat.failed'),
    version: z.literal(1),
    payload: z.object({ failure: agentFailureSchema, detail: z.string() }),
  }),
]);
export type EventContent = z.infer<typeof eventContentSchema>;

export type NewEvent = EventContent & { projectId: string };

/** An event as it is stored. Ids sort in the order the events happened. */
export type AppEvent = NewEvent & { id: string; deviceId: string; createdAt: string };
