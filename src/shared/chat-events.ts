import { z } from 'zod';
import { agentFailureSchema } from './agent';

/** What can happen in the chat with Dalang. Part of the events in `events.ts`. */
export const chatEvents = [
  z.object({
    type: z.literal('chat.you_said'),
    version: z.literal(1),
    payload: z.object({ text: z.string().min(1) }),
  }),
  z.object({
    type: z.literal('chat.you_attached'),
    version: z.literal(1),
    /** Files of the message just before. What is in them is not stored. */
    payload: z.object({ names: z.array(z.string().min(1)).min(1) }),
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
] as const;
