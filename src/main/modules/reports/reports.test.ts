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
