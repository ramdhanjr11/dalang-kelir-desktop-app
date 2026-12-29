import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { OTHER_WORK } from '../../../shared/report';
import { createAgentSetup } from '../../test/create-agent-setup';

const MONDAY = '2026-01-05';
const TUESDAY = '2026-01-06';
let setup: ReturnType<typeof createAgentSetup>;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 0, 5, 9) });
  setup = createAgentSetup();
});
afterEach(() => {
  vi.useRealTimers();
});

const linesOf = (day: string) =>
  setup.reports
    .read(day)
    .groups.flatMap(({ lines }) => lines.map(({ status, text }) => `${status}: ${text}`));

it('shows every day as it was at its end', () => {
  const ref = setup.addTask('Sign-in');
  setup.addTask('Idea', { status: 'issue' });
  setup.addTask('Later');
  setup.board.move(ref, 'running');
  expect(linesOf(MONDAY)).toEqual(['running: Sign-in', 'todo: Later']);

  vi.setSystemTime(new Date(2026, 0, 6, 9));
  setup.board.move(ref, 'done');
  expect(linesOf(TUESDAY)).toEqual(['done: Sign-in', 'todo: Later']);
  expect(linesOf(MONDAY)).toEqual(['running: Sign-in', 'todo: Later']);
  expect(linesOf('2026-01-07')).toEqual(['todo: Later']);
  expect(linesOf('2026-01-04')).toEqual([]);
  expect(setup.reports.read(TUESDAY).firstDay).toBe(MONDAY);
});

it('counts a paused task as in progress only on the day it was worked on', () => {
  const ref = setup.addTask('Sign-in');
  setup.board.move(ref, 'running');
  setup.board.move(ref, 'todo');
  expect(linesOf(MONDAY)).toEqual(['running: Sign-in']);
  expect(linesOf(TUESDAY)).toEqual(['todo: Sign-in']);
});

it('adds own work to a project or to none, on one day', () => {
  setup.reports.addWork({ projectId: setup.projectId, day: MONDAY, text: 'Called the shop' });
  setup.reports.addWork({ projectId: OTHER_WORK, day: MONDAY, text: 'Paid the bills' });
  const { groups } = setup.reports.read(MONDAY);
  expect(groups.map(({ name }) => name)).toEqual(['Store', undefined]);
  expect(linesOf(MONDAY)).toEqual(['done: Called the shop', 'done: Paid the bills']);
  expect(linesOf(TUESDAY)).toEqual([]);
  expect(() => {
    setup.reports.addWork({ projectId: 'unknown', day: MONDAY, text: 'Nothing' });
  }).toThrow('not_found');
});

it('leaves lines out of one day until they are restored', () => {
  const { taskId, projectId } = setup.addTask('Later');
  setup.reports.leaveOut({ projectId, day: MONDAY, lineId: taskId });
  expect(linesOf(MONDAY)).toEqual([]);
  expect(setup.reports.read(MONDAY).leftOut).toBe(1);
  expect(linesOf(TUESDAY)).toEqual(['todo: Later']);
  setup.reports.restore(MONDAY);
  expect(linesOf(MONDAY)).toEqual(['todo: Later']);
});

const explanationOf = (day: string) => setup.reports.read(day).groups[0]?.lines[0]?.explanation;

it('explains work in progress by its steps and finished work by its result', async () => {
  const ref = setup.addTask('Sign-in', { description: 'Let people sign in.' });
  expect(explanationOf(MONDAY)).toEqual({ kind: 'text', lines: ['Let people sign in.'] });
  await setup.supervisor.start(ref);
  const session = setup.provider.sessions.at(-1);
  await session?.useAppTool('plan_steps', { steps: ['Read the code', 'Add the button'] });
  await session?.useAppTool('report_progress', { done: 1, total: 2 });
  const progress = { kind: 'progress', finished: 'Read the code', current: 'Add the button' };
  expect(explanationOf(MONDAY)).toEqual(progress);

  vi.setSystemTime(new Date(2026, 0, 6, 9));
  const lines = { did: 'Added a Google button.', result: 'People can sign in. Tests pass.' };
  await expect(
    session?.useAppTool('finish_task', { ...lines, summary: 'Done', did: 'a'.repeat(81) }),
  ).rejects.toThrow();
  await session?.useAppTool('finish_task', { ...lines, summary: 'Done' });
  session?.emit({ type: 'turn_ended', costUsd: 1 });
  await vi.waitFor(() => {
    expect(setup.board.get(ref).status).toBe('done');
  });
  expect(explanationOf(TUESDAY)).toEqual({ kind: 'text', lines: [lines.did, lines.result] });
  expect(explanationOf(MONDAY)).toEqual(progress);
});

it('explains what waiting work waits for', async () => {
  const ref = setup.addTask('Colours');
  await setup.supervisor.start(ref);
  const session = setup.provider.sessions.at(-1);
  session?.emit({ type: 'said', text: 'Blue or green?' });
  session?.emit({ type: 'turn_ended', costUsd: 1 });
  await vi.waitFor(() => {
    expect(explanationOf(MONDAY)).toEqual({ kind: 'text', lines: ['Blue or green?'] });
  });
  await setup.supervisor.start(ref, 'Blue');
  setup.provider.sessions.at(-1)?.emit({ type: 'failed', reason: 'usage_limit', detail: '' });
  await vi.waitFor(() => {
    expect(explanationOf(MONDAY)).toEqual({ kind: 'failure', failure: 'usage_limit' });
  });
});

it('leaves out a removed task from that day on, and uses its new title', () => {
  const ref = setup.addTask('Sign in');
  const other = setup.addTask('Later');
  setup.board.edit(ref, { title: 'Sign-in', description: '' });
  vi.setSystemTime(new Date(2026, 0, 6, 9));
  setup.board.setRemoved(other, true);
  expect(linesOf(MONDAY)).toEqual(['todo: Sign-in', 'todo: Later']);
  expect(linesOf(TUESDAY)).toEqual(['todo: Sign-in']);
});
