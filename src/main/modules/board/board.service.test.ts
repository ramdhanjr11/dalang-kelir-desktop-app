import { beforeEach, expect, it, vi } from 'vitest';
import { openDatabase } from '../../platform/database';
import { migrations } from '../../platform/migrations';
import { createMemoryBus } from '../../test/create-memory-bus';
import { createBoardService, type BoardService, type NewTask } from '.';

const projectId = 'store';
let database: ReturnType<typeof openDatabase>;
let board: BoardService;

beforeEach(() => {
  database = openDatabase(':memory:', migrations);
  board = createBoardService(createMemoryBus(database));
});

function add(title: string, change: Partial<NewTask> = {}): string {
  return board.add(projectId, {
    title,
    description: '',
    status: 'todo',
    priority: 'medium',
    source: { kind: 'local', by: 'you' },
    ...change,
  });
}

const titles = () => board.read(projectId).tasks.map((task) => task.title);

it('refuses a move outside the flow and keeps the status', () => {
  const taskId = add('Sign-in', { status: 'issue' });
  expect(() => {
    board.move({ projectId, taskId }, 'running');
  }).toThrow('not_allowed');
  expect(board.read(projectId).tasks[0]?.status).toBe('issue');
});

it('starts a waiting task only after the other one is done', () => {
  const first = { projectId, taskId: add('Sign-in') };
  const second = { projectId, taskId: add('Tests', { waitsFor: first.taskId }) };
  const start = () => {
    board.move(second, 'running');
  };

  expect(start).toThrow('waits_for_other');
  board.move(first, 'running');
  expect(start).toThrow('waits_for_other');
  board.move(first, 'done');
  start();
  expect(board.read(projectId)).toMatchObject({ doneCount: 1, tasks: [{ status: 'running' }] });
});

it('refuses to wait for a task that does not exist', () => {
  expect(() => add('Tests', { waitsFor: 'missing' })).toThrow('not_found');
});

it('reorders within a column and stops at its ends', () => {
  add('Issue', { status: 'issue' });
  add('One');
  const taskId = add('Two');
  board.reorder({ projectId, taskId }, 'up');
  expect(titles()).toEqual(['Issue', 'Two', 'One']);
  board.reorder({ projectId, taskId }, 'up');
  expect(titles()).toEqual(['Issue', 'Two', 'One']);
});

it('keeps status, priority and order after a restart', () => {
  add('One');
  const taskId = add('Two', { status: 'issue' });
  board.move({ projectId, taskId }, 'todo');
  board.setPriority({ projectId, taskId }, 'high');
  board.reorder({ projectId, taskId }, 'up');

  const restarted = createBoardService(createMemoryBus(database));
  expect(restarted.read(projectId)).toEqual(board.read(projectId));
  expect(restarted.read(projectId).tasks[0]).toMatchObject({ title: 'Two', priority: 'high' });
});

it('keeps projects apart', () => {
  const taskId = add('Sign-in', { status: 'issue' });
  expect(board.read('blog').tasks).toEqual([]);
  expect(() => {
    board.move({ projectId: 'blog', taskId }, 'todo');
  }).toThrow('not_found');
});

it('lists finished tasks with the newest first', () => {
  vi.useFakeTimers({ now: new Date('2026-07-01T10:00:00Z') });
  board = createBoardService(createMemoryBus());
  for (const title of ['One', 'Two', 'Open']) {
    const ref = { projectId, taskId: add(title) };
    board.move(ref, 'running');
    if (title !== 'Open') board.move(ref, 'done');
    vi.advanceTimersByTime(60_000);
  }
  vi.useRealTimers();
  expect(board.readFinished(projectId)).toMatchObject([
    { title: 'Two', finishedAt: '2026-07-01T10:01:00.000Z' },
    { title: 'One' },
  ]);
});
