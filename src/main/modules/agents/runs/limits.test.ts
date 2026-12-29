import { beforeEach, expect, it, vi } from 'vitest';
import { defaultRules, type Rules } from '../../../../shared/rules';
import { createAgentSetup } from '../../../test/create-agent-setup';
import type { FakeSession } from '../../../test/fake-agent-provider';

let setup: ReturnType<typeof createAgentSetup>;

beforeEach(() => {
  setup = createAgentSetup();
});

const setRules = (change: Partial<Rules>) => {
  setup.rules.set(setup.projectId, { ...defaultRules, ...change });
};
function newestSession(): FakeSession {
  const session = setup.provider.sessions.at(-1);
  if (!session) throw new Error('No session was opened.');
  return session;
}
async function startTask(title: string, agent?: string) {
  const ref = setup.addTask(title);
  await setup.supervisor.start(ref, undefined, agent);
  return { ref, session: newestSession() };
}
const agent = (name: string, change = {}) => ({
  name,
  role: '',
  model: 'claude-haiku-5-5',
  limitUsd: 2,
  ...change,
});

it('gives every agent its own model, role and limit', async () => {
  setRules({ agents: [agent('Bima'), agent('Srikandi', { role: 'Design', limitUsd: null })] });
  const { ref, session } = await startTask('Colours', 'Srikandi');
  expect(setup.board.get(ref).agent).toBe('Srikandi');
  expect(session.options.model).toBe('claude-haiku-5-5');
  expect(session.options.instructions).toContain('You usually work on: Design.');
  // Three agents and Dalang share the $20 of the day.
  expect(session.options.budgetUsd).toBe(5);
  expect((await startTask('Tests')).session.options.budgetUsd).toBe(2);
});

it('runs only as many agents at once as the rules allow', async () => {
  setRules({ agentLimit: 1 });
  await startTask('One');
  await expect(startTask('Two')).rejects.toThrow('limit_reached');
  setRules({ agentLimit: 5, agents: [agent('Bima')] });
  await expect(startTask('Three')).rejects.toThrow('limit_reached');
});

it('stops and asks when an agent reaches its limit', async () => {
  const { ref, session } = await startTask('Sign-in');
  session.emit({ type: 'failed', reason: 'over_budget', detail: '' });
  await vi.waitFor(() => {
    expect(setup.board.get(ref)).toMatchObject({
      status: 'needs_you',
      stop: { failure: 'over_budget' },
    });
  });
  setup.dalang.say(setup.projectId, 'Go on');
  const answer = await newestSession().useAppTool('start_task', { task_id: ref.taskId });
  expect(answer).toMatch(/^Refused/);
  await setup.supervisor.start(ref);
  expect(setup.board.get(ref).status).toBe('running');
});

it('starts nothing more once the daily limit is reached', async () => {
  setRules({ dailyLimitUsd: 3 });
  const { session } = await startTask('One');
  session.emit({ type: 'turn_ended', costUsd: 2.5 });
  expect((await startTask('Two')).session.options.budgetUsd).toBeCloseTo(1 / 3);
  newestSession().emit({ type: 'turn_ended', costUsd: 0.5 });
  await expect(startTask('Three')).rejects.toThrow('daily_limit');
  expect(() => {
    setup.dalang.say(setup.projectId, 'Hello');
  }).toThrow('daily_limit');
});

it('lets Dalang do alone only what is switched on', async () => {
  const off = { startTasks: false, approveIssues: false, retryFailed: false };
  setRules({ alone: off });
  setup.dalang.say(setup.projectId, 'Do everything');
  const dalang = newestSession();
  const todo = setup.addTask('Todo');
  const issue = setup.addTask('Issue', { status: 'issue' });
  const start = () => dalang.useAppTool('start_task', { task_id: todo.taskId });
  const approve = () => dalang.useAppTool('approve_issue', { task_id: issue.taskId });
  expect(await start()).toMatch(/^Refused/);
  expect(await approve()).toMatch(/^Refused/);
  expect(setup.board.get(issue).status).toBe('issue');

  setRules({ alone: { ...off, startTasks: true, approveIssues: true } });
  expect(await approve()).toBe('It is a todo now.');
  expect(await start()).toMatch(/^Started/);
  newestSession().emit({ type: 'failed', reason: 'overloaded', detail: '' });
  await vi.waitFor(() => {
    expect(setup.board.get(todo).status).toBe('needs_you');
  });
  expect(await start()).toMatch(/^Refused/);
});

it('continues the chat with a newly chosen model', async () => {
  setup.dalang.say(setup.projectId, 'Hello');
  newestSession().emit({ type: 'turn_ended', costUsd: 1 });
  setRules({ dalangModel: 'claude-sonnet-5-6' });
  setup.dalang.say(setup.projectId, 'Go on');
  await vi.waitFor(() => {
    expect(setup.provider.sessions).toHaveLength(2);
  });
  expect(setup.provider.sessions[0]?.isStopped).toBe(true);
  expect(newestSession().options).toMatchObject({
    model: 'claude-sonnet-5-6',
    resume: 'session-1',
  });
  // A session that goes on starts with its earlier total.
  newestSession().emit({ type: 'turn_ended', costUsd: 3 });
  expect(setup.spending.read(setup.projectId)).toBe(3);
});

it('keeps everyone who works at the same time within the daily limit', async () => {
  setRules({ dailyLimitUsd: 6, agents: [agent('Bima', { limitUsd: 50 }), agent('Arjuna')] });
  const { ref, session } = await startTask('One', 'Bima');
  const second = await startTask('Two', 'Arjuna');
  setup.dalang.say(setup.projectId, 'How is it going?');
  const dalang = newestSession();
  const budgets = [session, second.session, dalang].map(({ options }) => options.budgetUsd ?? NaN);
  expect(budgets.every((budget) => budget > 0)).toBe(true);
  expect(budgets.reduce((sum, budget) => sum + budget)).toBeLessThanOrEqual(6);

  // What the first did not need is free again.
  session.emit({ type: 'turn_ended', costUsd: 1 });
  await vi.waitFor(() => {
    expect(setup.board.get(ref).status).toBe('needs_you');
  });
  await setup.supervisor.start(ref);
  expect(newestSession().options.budgetUsd).toBeGreaterThan(1);
});

it('counts what a paused agent and a stopped answer have cost', async () => {
  const { ref, session } = await startTask('One');
  session.cutOffCostUsd = 0.75;
  await setup.supervisor.pause(ref);
  expect(setup.work.read(ref).costUsd).toBe(0.75);
  await setup.supervisor.start(ref);
  newestSession().emit({ type: 'turn_ended', costUsd: 1 });
  expect(setup.work.read(ref).costUsd).toBe(1);

  setup.dalang.say(setup.projectId, 'Hello');
  newestSession().cutOffCostUsd = 0.5;
  await setup.dalang.stopAll();
  expect(setup.spending.read(setup.projectId)).toBe(1.5);
});

it('gives Dalang a new budget when the old one no longer fits', async () => {
  setRules({ dailyLimitUsd: 4 });
  const { projectId, dalang, provider } = setup;
  dalang.say(projectId, 'One');
  expect(newestSession().options.budgetUsd).toBe(1);
  newestSession().emit({ type: 'turn_ended', costUsd: 0.2 });
  dalang.say(projectId, 'Two');
  expect(provider.sessions).toHaveLength(1);
  newestSession().emit({ type: 'turn_ended', costUsd: 0.8 });
  dalang.say(projectId, 'Three');
  await vi.waitFor(() => {
    expect(provider.sessions).toHaveLength(2);
  });
  expect(newestSession().options).toMatchObject({ budgetUsd: 0.8, resume: 'session-1' });
});
