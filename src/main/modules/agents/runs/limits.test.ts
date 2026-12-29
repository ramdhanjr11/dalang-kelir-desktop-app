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
  expect(session.options.budgetUsd).toBe(20);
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
  expect((await startTask('Two')).session.options.budgetUsd).toBe(0.5);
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
  newestSession().emit({ type: 'turn_ended', costUsd: 2 });
  expect(setup.spending.read(setup.projectId)).toBe(3);
});
