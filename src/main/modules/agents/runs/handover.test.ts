import { beforeEach, expect, it, vi } from 'vitest';
import { createAgentSetup } from '../../../test/create-agent-setup';
import type { FakeSession } from '../../../test/fake-agent-provider';

const SONNET = 'claude-sonnet-5-6';
let setup: ReturnType<typeof createAgentSetup>;

beforeEach(() => {
  setup = createAgentSetup();
});

function newestSession(): FakeSession {
  const session = setup.provider.sessions.at(-1);
  if (!session) throw new Error('No session was opened.');
  return session;
}

async function startWork() {
  const ref = setup.addTask('Sign-in', { description: 'Let people sign in.' });
  await setup.supervisor.start(ref, 'Use Google');
  const session = newestSession();
  await session.useAppTool('plan_steps', { steps: ['Read the code', 'Add the button'] });
  await session.useAppTool('report_progress', { done: 1, total: 2 });
  session.emit({ type: 'said', text: 'The button is next.' });
  setup.changes.list.mockResolvedValue([{ path: 'src/auth.ts', added: 2, removed: 0 }]);
  return { ref, session };
}

it('gives a new session the goal, decisions, files and remaining steps', async () => {
  const { ref, session } = await startWork();
  await setup.supervisor.handOver(ref, SONNET);
  expect(session.isStopped).toBe(true);
  const next = newestSession();
  expect(next.options.model).toBe(SONNET);
  expect(next.options.resume).toBeUndefined();
  for (const part of [
    'Let people sign in.',
    '- Use Google',
    '- src/auth.ts',
    '[done] Read the code',
    '[to do] Add the button',
    'The button is next.',
  ]) {
    expect(next.received[0]).toContain(part);
  }
  expect(setup.board.get(ref)).toMatchObject({ status: 'running', agent: 'Bima' });
});

it('keeps the old log readable and the chosen model for this task', async () => {
  const { ref } = await startWork();
  await setup.supervisor.handOver(ref, SONNET);
  const types = setup.work.read(ref).log.map(({ type }) => type);
  expect(types).toContain('agent.said');
  expect(types).toContain('agent.handed_over');
  await setup.supervisor.pause(ref);
  await setup.supervisor.start(ref);
  expect(newestSession().options).toMatchObject({ model: SONNET, resume: 'session-2' });
});

it('never opens another session by itself when the account reaches its limit', async () => {
  const { ref, session } = await startWork();
  session.emit({ type: 'failed', reason: 'usage_limit', detail: '' });
  await vi.waitFor(() => {
    expect(setup.board.get(ref).status).toBe('needs_you');
  });
  expect(setup.provider.sessions).toHaveLength(1);
  await setup.supervisor.handOver(ref, SONNET);
  expect(setup.board.get(ref).status).toBe('running');
});

it('hands over only work that has begun and is not done', async () => {
  const fresh = setup.addTask('New');
  await expect(setup.supervisor.handOver(fresh, SONNET)).rejects.toThrow('not_allowed');
  const { ref, session } = await startWork();
  await session.useAppTool('finish_task', {
    summary: 'Done',
    did: 'Changed the page.',
    result: 'It works as asked.',
  });
  session.emit({ type: 'turn_ended', costUsd: 1 });
  await vi.waitFor(() => {
    expect(setup.board.get(ref).status).toBe('done');
  });
  await expect(setup.supervisor.handOver(ref, SONNET)).rejects.toThrow('not_allowed');
});

it('lets Dalang hear the end of a task that was handed over', async () => {
  setup.dalang.say(setup.projectId, 'Do it');
  const dalang = newestSession();
  const ref = setup.addTask('Filter');
  await dalang.useAppTool('start_task', { task_id: ref.taskId });
  dalang.emit({ type: 'turn_ended', costUsd: 0 });
  await setup.supervisor.handOver(ref, SONNET);
  newestSession().emit({ type: 'failed', reason: 'overloaded', detail: '' });
  await vi.waitFor(() => {
    expect(dalang.received.at(-1)).toContain('overloaded');
  });
});

it('starts a new conversation for Dalang that knows the old one', async () => {
  setup.dalang.say(setup.projectId, 'Hello');
  const old = newestSession();
  old.emit({ type: 'said', text: 'Hi there' });
  old.emit({ type: 'turn_ended', costUsd: 0 });
  await setup.dalang.handOver(setup.projectId);
  expect(old.isStopped).toBe(true);
  setup.dalang.say(setup.projectId, 'Go on');
  const next = newestSession();
  expect(next.options.resume).toBeUndefined();
  expect(next.received[0]).toMatch(/User: Hello[\s\S]*You: Hi there[\s\S]*Go on$/);
  expect(setup.dalang.read(setup.projectId).messages).toHaveLength(3);
});
