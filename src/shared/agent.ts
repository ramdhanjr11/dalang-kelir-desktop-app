import { z } from 'zod';

/** Why an agent could not go on, in words the app understands. */
export const agentFailureSchema = z.enum([
  'signed_out',
  'usage_limit',
  'over_budget',
  'overloaded',
  'model_missing',
  'history_missing',
  'stopped_unexpectedly',
]);
export type AgentFailure = z.infer<typeof agentFailureSchema>;

/** How the work of an agent on a task ended, for now or for good. */
export const agentStopSchema = z.object({
  reason: z.enum(['finished', 'paused', 'interrupted', 'asked', 'failed']),
  failure: agentFailureSchema.optional(),
  /** The summary, question or error in the agent's own words. */
  detail: z.string(),
});
export type AgentStop = z.infer<typeof agentStopSchema>;
