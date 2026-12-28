import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { defaultRules } from '../../../shared/rules';
import { createAgentSetup } from '../../test/create-agent-setup';

let setup: ReturnType<typeof createAgentSetup>;

const setDay = (day: number) => {
  vi.setSystemTime(new Date(2026, 0, day, 12));
};
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  setDay(5);
  setup = createAgentSetup();
});
afterEach(() => {
  vi.useRealTimers();
});

async function finishTask(costUsd: number) {
  const ref = setup.addTask('Sign-in');
  await setup.supervisor.start(ref);
  const session = setup.provider.sessions.at(-1);
  const report = { summary: 'Done', did: 'Changed it.', result: 'It works.' };
  await session?.useAppTool('finish_task', report);
  session?.emit({ type: 'turn_ended', costUsd });
  await vi.waitFor(() => {
    expect(setup.board.get(ref).status).toBe('done');
  });
}

const readStore = () => {
  const [store] = setup.usage.read('7');
  if (!store) throw new Error('There is no project.');
  return store;
};

it('has every day of the period, with today last', () => {
  const { days, before } = readStore();
  expect(days).toHaveLength(7);
  expect(days[0]).toEqual({ day: '2025-12-30', costUsd: 0, finished: 0 });
  expect(days.at(-1)?.day).toBe('2026-01-05');
  expect(before).toEqual({ costUsd: 0, finished: 0 });
  expect(setup.usage.read('30')[0]?.days).toHaveLength(30);
});

it('counts cost and finished tasks on the day they happened', async () => {
  await finishTask(1.5);
  setDay(6);
  await finishTask(0.5);
  await finishTask(0.25);
  expect(readStore().days.slice(-2)).toEqual([
    { day: '2026-01-05', costUsd: 1.5, finished: 1 },
    { day: '2026-01-06', costUsd: 0.75, finished: 2 },
  ]);
});

it('adds up the days before, and forgets nothing after a restart', async () => {
  await finishTask(1.5);
  setDay(12);
  setup = createAgentSetup(setup.database);
  expect(readStore().before).toEqual({ costUsd: 1.5, finished: 1 });
  expect(readStore().days.every(({ finished }) => finished === 0)).toBe(true);
});

it('gives each project its own numbers and its limit of now', async () => {
  await finishTask(1);
  setup.projects.add({ name: 'Blog', folder: '/blog' });
  setup.rules.set(setup.projectId, { ...defaultRules, dailyLimitUsd: 50 });
  const usage = setup.usage.read('7');
  expect(usage.map(({ name, dailyLimitUsd }) => [name, dailyLimitUsd])).toEqual([
    ['Store', 50],
    ['Blog', 20],
  ]);
  expect(usage[1]?.days.at(-1)?.costUsd).toBe(0);
});
