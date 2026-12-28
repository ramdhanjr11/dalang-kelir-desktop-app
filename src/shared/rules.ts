import { z } from 'zod';

/** The models an agent can use, strongest first. */
export const modelNames: Record<string, string> = {
  'claude-fable-5-2': 'Fable 5.2',
  'claude-opus-5-6': 'Opus 5.6',
  'claude-sonnet-5-6': 'Sonnet 5.6',
  'claude-haiku-5-5': 'Haiku 5.5',
};
const DEFAULT_MODEL = 'claude-opus-5-6';

export const agentNames = [
  'Bima',
  'Arjuna',
  'Srikandi',
  'Gatotkaca',
  'Nakula',
  'Sadewa',
  'Yudistira',
  'Kresna',
] as const;

export const MOST_AGENTS_AT_ONCE = 6;

const limitUsd = z.number().positive().max(1_000).nullable();
// Not a fixed list, because stored rules must stay readable when a model is retired.
const model = z.string().min(1).max(100);

export const agentRuleSchema = z.object({
  name: z.string().trim().min(1).max(40),
  /** What the agent is good at, so Dalang can choose. */
  role: z.string().trim().max(200),
  model,
  /** What it may spend before it stops and asks. Null means no limit. */
  limitUsd,
});
export type AgentRule = z.infer<typeof agentRuleSchema>;

const aloneSchema = z.object({
  startTasks: z.boolean(),
  approveIssues: z.boolean(),
  retryFailed: z.boolean(),
});
/** What Dalang may do without asking. */
export type Alone = z.infer<typeof aloneSchema>;

export const rulesSchema = z.object({
  dalangModel: model,
  agents: z
    .array(agentRuleSchema)
    .min(1)
    .max(agentNames.length)
    .refine((agents) => new Set(agents.map(({ name }) => name)).size === agents.length),
  agentLimit: z.int().min(1).max(MOST_AGENTS_AT_ONCE),
  dailyLimitUsd: limitUsd,
  alone: aloneSchema,
});
export type Rules = z.infer<typeof rulesSchema>;

export const createAgentRule = (name: string): AgentRule => ({
  name,
  role: '',
  model: DEFAULT_MODEL,
  limitUsd: 5,
});

export const defaultRules: Rules = {
  dalangModel: DEFAULT_MODEL,
  agents: agentNames.slice(0, 4).map(createAgentRule),
  agentLimit: 3,
  dailyLimitUsd: 20,
  alone: { startTasks: true, approveIssues: false, retryFailed: true },
};
