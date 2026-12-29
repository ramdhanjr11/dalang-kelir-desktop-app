import { beforeEach, expect, it, vi } from 'vitest';
import type { AppEvent } from '../../../shared/events';
import { createAgentSetup } from '../../test/create-agent-setup';
import type { TaskRef } from '../board';
import type { PreparedAction } from '.';

let setup: ReturnType<typeof createAgentSetup>;
let ref: TaskRef;
let controller: AbortController;
let log: AppEvent[];

beforeEach(() => {
  setup = createAgentSetup();
  controller = new AbortController();
  ref = setup.addTask('Sign-in');
  setup.board.move(ref, 'running');
  log = [];
  setup.bus.onRecorded((events) => {
    log.push(...events);
  });
});

function createAction(change: Partial<PreparedAction> = {}) {
  const run = vi.fn<PreparedAction['run']>(() =>
    Promise.resolve({ isOk: true, result: 'Exit code 0', text: 'All tests passed' }),
  );
  const action: PreparedAction = {
    kind: 'command',
    target: 'C:/work',
    command: 'npm test',
    reason: 'To check my work',
    run,
    ...change,
  };
  return { run, action };
}

const request = (action: PreparedAction) =>
  setup.broker.request({ ref, agent: 'Bima', signal: controller.signal }, action);

async function waitForQuestion() {
  return vi.waitFor(() => {
    const action = setup.board.get(ref).pendingAction;
    if (!action) throw new Error('Nothing waits yet.');
    return action;
  });
}

it('refuses everything without a rule', async () => {
  const { run, action } = createAction({ kind: 'push' });
  expect(await request(action)).toMatch(/^Not allowed/);
  expect(run).not.toHaveBeenCalled();
  expect(setup.board.get(ref).status).toBe('running');
});

it('shows the exact action, waits, and runs it once after a yes', async () => {
  setup.permissions.set(setup.projectId, 'command', 'ask');
  const { run, action } = createAction();
  const answer = request(action);
  const shown = await waitForQuestion();
  expect(shown).toMatchObject({ command: 'npm test', target: 'C:/work', kind: 'command' });
  expect(setup.board.get(ref).status).toBe('needs_you');
  expect(run).not.toHaveBeenCalled();

  setup.broker.decide(ref, { actionId: shown.id, isApproved: true });
  expect(await answer).toBe('All tests passed');
  expect(run).toHaveBeenCalledOnce();
  expect(setup.board.get(ref)).toMatchObject({ status: 'running', pendingAction: undefined });
  expect(() => {
    setup.broker.decide(ref, { actionId: shown.id, isApproved: true });
  }).toThrow('not_found');
});

it('does not use an approval for another action', async () => {
  setup.permissions.set(setup.projectId, 'command', 'ask');
  const first = createAction();
  const second = createAction({ command: 'npm run other' });
  const answers = [request(first.action), request(second.action)];
  const shown = await waitForQuestion();
  setup.broker.decide(ref, { actionId: shown.id, isApproved: true });
  await answers[0];
  const next = await waitForQuestion();
  expect(next.command).toBe('npm run other');
  expect(() => {
    setup.broker.decide(ref, { actionId: shown.id, isApproved: true });
  }).toThrow('not_found');
  expect(second.run).not.toHaveBeenCalled();
});

it('passes a no and the reason to the agent', async () => {
  setup.permissions.set(setup.projectId, 'command', 'ask');
  const { run, action } = createAction();
  const answer = request(action);
  const { id } = await waitForQuestion();
  setup.broker.decide(ref, { actionId: id, isApproved: false, message: 'Use npm run check' });
  expect(await answer).toBe('The user said no. Use npm run check');
  expect(run).not.toHaveBeenCalled();
});

it('runs an automatic action without asking, but still logs it', async () => {
  setup.permissions.set(setup.projectId, 'push', 'auto');
  log = [];
  await request(createAction({ kind: 'push' }).action);
  expect(log.map(({ type }) => type)).toEqual([
    'action.requested',
    'action.decided',
    'action.finished',
  ]);
  expect(log[1]?.payload).toMatchObject({ decision: 'automatic', by: 'rule' });
});

it('never allows an automatic command, also not from stored data', async () => {
  expect(() => {
    setup.permissions.set(setup.projectId, 'command', 'auto');
  }).toThrow('not_allowed');
  setup.bus.record({
    type: 'permission.set',
    version: 1,
    projectId: setup.projectId,
    payload: { action: 'command', level: 'auto' },
  });
  expect(await request(createAction().action)).toMatch(/^Not allowed/);
});

it('keeps permissions of projects apart', () => {
  setup.permissions.set(setup.projectId, 'push', 'auto');
  expect(setup.permissions.read('blog').push).toBe('deny');
});

it('keeps secrets out of the log', async () => {
  const key = `ghp_${'a'.repeat(30)}`;
  await request(createAction({ command: `deploy ${key}` }).action);
  expect(JSON.stringify(log)).not.toContain(key);
});

it('withdraws the question when its agent is stopped', async () => {
  const task = setup.addTask('Tests');
  setup.permissions.set(setup.projectId, 'command', 'ask');
  await setup.supervisor.start(task);
  const session = setup.provider.sessions[0];
  const answer = session?.useAppTool('run_command', { command: 'npm test', reason: 'To check' });
  await vi.waitFor(() => {
    expect(setup.board.get(task).status).toBe('needs_you');
  });
  await setup.supervisor.stopAll();
  expect(await answer).toMatch(/^The user said no/);
  expect(setup.board.get(task)).toMatchObject({ status: 'todo', pendingAction: undefined });
});

it('withdraws the question after a crash', async () => {
  setup.permissions.set(setup.projectId, 'command', 'ask');
  void request(createAction().action);
  await waitForQuestion();
  setup = createAgentSetup(setup.database);
  setup.supervisor.recoverAll();
  expect(setup.board.get(ref)).toMatchObject({
    status: 'todo',
    pendingAction: undefined,
    stop: { reason: 'interrupted' },
  });
});
