import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAgentSetup } from '../../test/create-agent-setup';

let setup: ReturnType<typeof createAgentSetup>;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 0, 5, 7) });
  setup = createAgentSetup();
});
afterEach(() => {
  vi.useRealTimers();
});

const read = () => setup.schedules.read(setup.projectId);

it('never starts a removed task, until it is back', async () => {
  const ref = setup.addTask('Sign-in');
  const at = new Date(2026, 0, 5, 8).toISOString();
  setup.schedules.add(ref.projectId, { kind: 'once', taskId: ref.taskId, at });
  setup.board.setRemoved(ref, true);
  vi.setSystemTime(new Date(2026, 0, 5, 8, 1));
  await setup.schedules.check();
  expect(read()).toEqual([]);
  expect(setup.provider.sessions).toHaveLength(0);
  setup.board.setRemoved(ref, false);
  await setup.schedules.check();
  expect(setup.board.get(ref).status).toBe('running');
});

it('asks the user when the task before it was removed', async () => {
  const first = setup.addTask('Sign-in');
  const { projectId, taskId } = setup.addTask('Tests');
  setup.schedules.add(projectId, { kind: 'after', taskId, afterTaskId: first.taskId });
  setup.board.setRemoved(first, true);
  await setup.schedules.check();
  expect(read()[0]?.waiting?.reason).toBe('other_removed');
  expect(setup.provider.sessions).toHaveLength(0);
  await setup.schedules.approve(projectId, read()[0]?.id ?? '');
  expect(setup.board.get({ projectId, taskId }).status).toBe('running');
});

it('makes a new task when the last one of a repeating schedule was removed', async () => {
  const plan = { title: 'Check issues', description: '', days: [1, 2], time: '08:00' };
  setup.schedules.add(setup.projectId, { kind: 'repeat', ...plan });
  const tasks = () => setup.board.read(setup.projectId).tasks;
  vi.setSystemTime(new Date(2026, 0, 5, 8, 1));
  await setup.schedules.check();
  const first = { projectId: setup.projectId, taskId: tasks()[0]?.id ?? '' };
  await setup.supervisor.pause(first);
  setup.board.setRemoved(first, true);
  vi.setSystemTime(new Date(2026, 0, 6, 8, 1));
  await setup.schedules.check();
  expect(tasks()).toHaveLength(1);
  expect(tasks()[0]?.id).not.toBe(first.taskId);
});
