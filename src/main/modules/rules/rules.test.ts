import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { defaultRules, rulesSchema } from '../../../shared/rules';
import { createMemoryBus } from '../../test/create-memory-bus';
import { createRulesService, Spending } from '.';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 0, 5, 23, 50) });
});
afterEach(() => {
  vi.useRealTimers();
});

const agentCost = (taskId: string, costUsd: number) =>
  ({ type: 'agent.cost', version: 1, projectId: 'a', payload: { taskId, costUsd } }) as const;

it('keeps the rules of each project apart', () => {
  const rules = createRulesService(createMemoryBus());
  rules.set('a', { ...defaultRules, agentLimit: 1 });
  expect(rules.read('a').agentLimit).toBe(1);
  expect(rules.read('b')).toEqual(defaultRules);
});

it('refuses two agents with the same name, or none', () => {
  const [agent] = defaultRules.agents;
  expect(rulesSchema.safeParse(defaultRules).success).toBe(true);
  expect(rulesSchema.safeParse({ ...defaultRules, agents: [agent, agent] }).success).toBe(false);
  expect(rulesSchema.safeParse({ ...defaultRules, agents: [] }).success).toBe(false);
});

it('adds up what every session spent on a day', () => {
  const bus = createMemoryBus();
  const spending = new Spending(bus);
  bus.record(agentCost('one', 1), agentCost('one', 1.5), agentCost('two', 2));
  expect(spending.read('a')).toBe(3.5);
  bus.record(
    { type: 'agent.assigned', version: 1, projectId: 'a', payload: { taskId: 'one', agent: 'B' } },
    agentCost('one', 4),
  );
  expect(spending.read('a')).toBe(7.5);
  expect(spending.read('b')).toBe(0);
});

it('starts again at midnight on this computer', () => {
  const bus = createMemoryBus();
  const spending = new Spending(bus);
  bus.record(agentCost('one', 1));
  vi.setSystemTime(new Date(2026, 0, 6, 0, 10));
  expect(spending.read('a')).toBe(0);
  bus.record(agentCost('one', 1.25));
  expect(spending.read('a')).toBe(0.25);
  expect(spending.read('a', '2026-01-05')).toBe(1);
});
