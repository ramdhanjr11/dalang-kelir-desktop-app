import { beforeEach, expect, it, vi } from 'vitest';
import { createAgentSetup } from '../../../test/create-agent-setup';
import type { FakeSession } from '../../../test/fake-agent-provider';

let setup: ReturnType<typeof createAgentSetup>;

beforeEach(() => {
  setup = createAgentSetup();
});

function sessionAt(index: number): FakeSession {
  const session = setup.provider.sessions.at(index);
  if (!session) throw new Error('This session was not opened.');
  return session;
}

async function startTask(title: string) {
  const ref = setup.addTask(title);
  await setup.supervisor.start(ref);
  return { ref, session: sessionAt(-1) };
}

it('gives each agent its own name, session and folder', async () => {
  const one = await startTask('Sign-in');
  const two = await startTask('Tests');
  expect(setup.board.get(one.ref)).toMatchObject({ status: 'running', agent: 'Bima' });
  expect(setup.board.get(two.ref)).toMatchObject({ status: 'running', agent: 'Arjuna' });
  expect(one.session.options.folder).not.toBe(two.session.options.folder);
  expect(one.session.received).toEqual(['Task: Sign-in']);
});

it('gives the user the folder of the agent, but only of a task with one', async () => {
  const { ref, session } = await startTask('Sign-in');
  expect(await setup.supervisor.prepareFolder(ref)).toBe(session.options.folder);
  const untouched = setup.addTask('Tests');
  expect(() => setup.supervisor.prepareFolder(untouched)).toThrow('not_allowed');
});

it('respects the limit and frees a place when an agent stops', async () => {
  const first = await startTask('One');
  await startTask('Two');
  await startTask('Three');
  const fourth = setup.addTask('Four');
  await expect(setup.supervisor.start(fourth)).rejects.toThrow('limit_reached');
  await setup.supervisor.pause(first.ref);
  await setup.supervisor.start(fourth);
  expect(setup.board.get(fourth).status).toBe('running');
});

it('keeps the limit when many tasks start at the same moment', async () => {
  const refs = ['1', '2', '3', '4', '5'].map((title) => setup.addTask(title));
  const results = await Promise.allSettled(refs.map((ref) => setup.supervisor.start(ref)));
  expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(3);
  expect(setup.provider.sessions).toHaveLength(3);
});

it('never runs the same task twice', async () => {
  const ref = setup.addTask('Sign-in');
  const results = await Promise.allSettled([
    setup.supervisor.start(ref),
    setup.supervisor.start(ref),
  ]);
  expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'rejected']);
  expect(setup.provider.sessions).toHaveLength(1);
});

it('finishes a task, saves the work and shows the progress', async () => {
  const { ref, session } = await startTask('Sign-in');
  await session.useAppTool('report_progress', { done: 2, total: 5 });
  expect(setup.board.get(ref).steps).toEqual({ done: 2, total: 5 });
  await session.useAppTool('finish_task', {
    summary: 'Sign-in works',
    did: 'Changed the page.',
    result: 'It works as asked.',
  });
  session.emit({ type: 'turn_ended', costUsd: 0.1 });
  await vi.waitFor(() => {
    expect(setup.board.get(ref).status).toBe('done');
  });
  expect(setup.saved).toEqual([session.options.folder]);
  expect(session.isStopped).toBe(true);
});

it('waits for an answer and goes on in the same session', async () => {
  const { ref, session } = await startTask('Sign-in');
  session.emit({ type: 'said', text: 'Which provider?' });
  session.emit({ type: 'turn_ended', costUsd: 0.1 });
  await vi.waitFor(() => {
    expect(setup.board.get(ref)).toMatchObject({
      status: 'needs_you',
      stop: { reason: 'asked', detail: 'Which provider?' },
    });
  });
  await setup.supervisor.start(ref, 'Google');
  expect(sessionAt(-1).options.resume).toBe('session-1');
  expect(sessionAt(-1).received).toEqual(['Google']);
  expect(setup.board.get(ref)).toMatchObject({ status: 'running', agent: 'Bima' });
  expect(setup.board.get(ref).stop).toBeUndefined();
});

it('leaves the others alone when one agent fails', async () => {
  const one = await startTask('One');
  const two = await startTask('Two');
  one.session.emit({ type: 'failed', reason: 'usage_limit', detail: 'Limit reached' });
  await vi.waitFor(() => {
    expect(setup.board.get(one.ref)).toMatchObject({
      status: 'needs_you',
      stop: { reason: 'failed', failure: 'usage_limit' },
    });
  });
  expect(setup.board.get(two.ref).status).toBe('running');
  expect(two.session.isStopped).toBe(false);
});

it('starts over when the earlier session is gone', async () => {
  const { ref } = await startTask('Sign-in');
  await setup.supervisor.pause(ref);
  setup.provider.canResume = false;
  await setup.supervisor.start(ref);
  await vi.waitFor(() => {
    expect(setup.board.get(ref).stop?.failure).toBe('history_missing');
  });
  await setup.supervisor.start(ref);
  expect(sessionAt(-1).options.resume).toBeUndefined();
});

it('stops every agent and keeps the progress', async () => {
  const one = await startTask('One');
  const two = await startTask('Two');
  await one.session.useAppTool('report_progress', { done: 1, total: 3 });
  await setup.supervisor.stopAll();
  expect([one.session.isStopped, two.session.isStopped]).toEqual([true, true]);
  expect(setup.board.get(one.ref)).toMatchObject({ status: 'todo', steps: { done: 1, total: 3 } });
  await setup.supervisor.start(one.ref);
  expect(sessionAt(-1).options.resume).toBe('session-1');
});

it('stops an agent whose folder is still being prepared', async () => {
  const ref = setup.addTask('Sign-in');
  const starting = setup.supervisor.start(ref);
  await setup.supervisor.stopAll();
  await starting;
  expect(setup.provider.sessions).toHaveLength(0);
  expect(setup.board.get(ref).status).toBe('todo');
  await setup.supervisor.start(ref);
  expect(setup.board.get(ref).status).toBe('running');
});

it('loses and doubles nothing after a crash', async () => {
  const { ref } = await startTask('Sign-in');
  // The app is gone without a chance to save anything. A new one opens the same data.
  setup = createAgentSetup(setup.database);
  setup.supervisor.recoverAll();
  setup.supervisor.recoverAll();
  expect(setup.board.get(ref)).toMatchObject({ status: 'todo', stop: { reason: 'interrupted' } });
  expect(setup.provider.sessions).toHaveLength(0);
  await setup.supervisor.start(ref);
  expect(sessionAt(0).options.resume).toBe('session-1');
});

it('turns a reported problem into an issue', async () => {
  const { ref, session } = await startTask('Sign-in');
  await session.useAppTool('report_problem', { title: 'Cart crash', description: '' });
  expect(setup.board.read(ref.projectId).tasks).toContainEqual(
    expect.objectContaining({
      title: 'Cart crash',
      status: 'issue',
      source: { kind: 'local', by: 'Bima' },
    }),
  );
});
