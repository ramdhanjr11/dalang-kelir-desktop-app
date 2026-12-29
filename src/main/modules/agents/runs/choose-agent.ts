import type { AgentRule, Rules } from '../../../../shared/rules';
import { Refusal } from '../../../refusal';

interface Choice {
  /** Agents that are working now. */
  taken: ReadonlySet<string>;
  /** Names in the order they are preferred. */
  preferred: (string | undefined)[];
}

/** The preferred agent if it is free, or else the first free one. */
export function chooseAgent({ agents }: Rules, { taken, preferred }: Choice): AgentRule {
  const free = agents.filter(({ name }) => !taken.has(name));
  const wanted = preferred.map((name) => free.find((agent) => agent.name === name));
  const agent = wanted.find((found) => found !== undefined) ?? free[0];
  if (!agent) throw new Refusal('limit_reached');
  return agent;
}

/** What the agent may spend now. Undefined means no limit. */
export function findBudget({ dailyLimitUsd }: Rules, agent: AgentRule, spentToday: number) {
  const leftToday = dailyLimitUsd === null ? Infinity : dailyLimitUsd - spentToday;
  if (leftToday <= 0) throw new Refusal('daily_limit');
  const budget = Math.min(leftToday, agent.limitUsd ?? Infinity);
  return budget === Infinity ? undefined : budget;
}
