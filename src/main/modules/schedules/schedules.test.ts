import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { defaultRules } from '../../../shared/rules';
import type { Plan } from '../../../shared/schedule';
import { createAgentSetup } from '../../test/create-agent-setup';

let setup: ReturnType<typeof createAgentSetup>;

// A Monday.
const setTime = (day: number, hours: number, minutes = 0) => {
  vi.setSystemTime(new Date(2026, 0, day, hours, minutes));
};
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  setTime(5, 7);
  setup = createAgentSetup();
});
afterEach(() => {
  vi.useRealTimers();
});

const reopen = (database: DatabaseSync = setup.database) => {
  setup = createAgentSetup(database);
  setup.supervisor.recoverAll();
  setup.schedules.recover();
};
const add = (plan: Plan) => {
  setup.schedules.add(setup.projectId, plan);
};
const once = (taskId: string, day: number, hours: number): Plan => ({
  kind: 'once',
  taskId,
  at: new Date(2026, 0, day, hours).toISOString(),
});
const weekdays: Plan = {
  kind: 'repeat',
  title: 'Check new issues',
  description: '',
  days: [1, 2, 3, 4, 5],
  time: '08:00',
};
const tasks = () => setup.board.read(setup.projectId).tasks;
const only = () => {
  const [schedule] = setup.schedules.read(setup.projectId);
  if (!schedule) throw new Error('There is no schedule.');
  return schedule;
};
const count = () => setup.schedules.read(setup.projectId).length;
const finish = async (taskId: string) => {
  const ref = { projectId: setup.projectId, taskId };
  await setup.supervisor.pause(ref);
  setup.board.move(ref, 'running');
  setup.board.move(ref, 'done');
};

it('starts a task once at its time and not before', async () => {
  const ref = setup.addTask('Sign-in');
  add(once(ref.taskId, 5, 8));
  await setup.schedules.check();
  expect(setup.board.get(ref).status).toBe('todo');
  setTime(5, 8);
  await setup.schedules.check();
  expect(setup.board.get(ref).status).toBe('running');
  expect(count()).toBe(0);
});

it('makes and starts a new task every time it repeats', async () => {
  add(weekdays);
  expect(only().nextAt).toBe(new Date(2026, 0, 5, 8).toISOString());
  setTime(5, 8, 1);
  await setup.schedules.check();
  await setup.schedules.check();
  expect(tasks()).toMatchObject([{ title: 'Check new issues', status: 'running' }]);
  await finish(tasks()[0]?.id ?? '');

  setTime(6, 8);
  await setup.schedules.check();
  expect(tasks()).toHaveLength(1);
  await finish(tasks()[0]?.id ?? '');
  // Saturday.
  setTime(10, 8);
  expect(only().nextAt).toBe(new Date(2026, 0, 12, 8).toISOString());
});

it('does not pile up tasks while the last one is not done', async () => {
  add(weekdays);
  setTime(5, 8);
  await setup.schedules.check();
  setTime(6, 8);
  await setup.schedules.check();
  expect(tasks()).toHaveLength(1);
  expect(only().waiting?.reason).toBe('still_busy');
  await finish(tasks()[0]?.id ?? '');
  await setup.schedules.check();
  expect(tasks()).toMatchObject([{ status: 'running' }]);
  expect(only().waiting).toBeUndefined();
});

it('starts a task after another one is done', async () => {
  const first = setup.addTask('First');
  const second = setup.addTask('Second');
  add({ kind: 'after', taskId: second.taskId, afterTaskId: first.taskId });
  expect(only()).toMatchObject({ title: 'Second', afterTitle: 'First' });
  await setup.schedules.check();
  expect(setup.board.get(second).status).toBe('todo');
  await setup.supervisor.start(first);
  await finish(first.taskId);
  await setup.schedules.check();
  expect(setup.board.get(second).status).toBe('running');
});

it('waits for a free place and then starts by itself', async () => {
  setup.rules.set(setup.projectId, { ...defaultRules, agentLimit: 1 });
  const busy = setup.addTask('Busy');
  const ref = setup.addTask('Sign-in');
  await setup.supervisor.start(busy);
  add(once(ref.taskId, 5, 8));
  setTime(5, 8);
  await setup.schedules.check();
  expect(only().waiting?.reason).toBe('limit_reached');
  expect(setup.schedules.countWaiting(setup.projectId)).toBe(0);
  await setup.supervisor.pause(busy);
  await setup.schedules.check();
  expect(setup.board.get(ref).status).toBe('running');
});

it('starts nothing by itself after Stop all', async () => {
  setup.rules.set(setup.projectId, { ...defaultRules, agentLimit: 1 });
  await setup.supervisor.start(setup.addTask('Busy'));
  const ref = setup.addTask('Sign-in');
  add(once(ref.taskId, 5, 8));
  setTime(5, 8);
  await setup.schedules.check();
  setup.schedules.hold();
  await setup.supervisor.stopAll();
  await setup.schedules.check();
  expect(setup.board.get(ref).status).toBe('todo');
  expect(only().waiting?.reason).toBe('held');
});

it('asks before it starts what was missed while the app was closed', async () => {
  const ref = setup.addTask('Sign-in');
  add(once(ref.taskId, 5, 8));
  add(weekdays);
  setTime(7, 8, 1);
  reopen();
  await setup.schedules.check();
  expect(tasks().map(({ status }) => status)).toEqual(['todo']);
  expect(setup.schedules.countWaiting(setup.projectId)).toBe(2);

  const [first, second] = setup.schedules.read(setup.projectId);
  await setup.schedules.approve(setup.projectId, first?.id ?? '');
  expect(setup.board.get(ref).status).toBe('running');
  setup.schedules.skip(setup.projectId, second?.id ?? '');
  expect(tasks()).toHaveLength(1);
  expect(only().nextAt).toBe(new Date(2026, 0, 8, 8).toISOString());
});

it('also asks when the computer slept through the time', async () => {
  const ref = setup.addTask('Sign-in');
  add(once(ref.taskId, 5, 8));
  setTime(5, 12);
  await setup.schedules.check();
  expect(setup.board.get(ref).status).toBe('todo');
  expect(only().waiting?.reason).toBe('missed');
});

it('refuses issues and schedules of another project', () => {
  const issue = setup.addTask('Idea', { status: 'issue' });
  expect(() => {
    add(once(issue.taskId, 5, 8));
  }).toThrow('not_allowed');
  add(weekdays);
  expect(() => {
    setup.schedules.remove('other', only().id);
  }).toThrow('not_found');
  setup.schedules.remove(setup.projectId, only().id);
  expect(count()).toBe(0);
});
