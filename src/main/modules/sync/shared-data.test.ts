import { randomBytes, randomUUID } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { NewEvent } from '../../../shared/events';
import { defaultRules } from '../../../shared/rules';
import { createMemoryBus } from '../../test/create-memory-bus';
import { createMemoryFiles } from '../../test/create-pretend-google';
import { createBoardService } from '../board';
import { exchangeEvents } from './exchange-events';
import { removeOtherKeys } from './key-id';
import { PART_SIZE, SharedLog } from './shared-log';
import { SyncNotes } from './sync-notes';

const projectId = 'store';
const task = {
  title: 'Cart crash',
  description: '',
  status: 'issue',
  priority: 'low',
  source: { kind: 'local', by: 'you' },
} as const;
const setRules = (agentLimit: number): NewEvent => ({
  type: 'rules.set',
  version: 1,
  projectId,
  payload: { rules: { ...defaultRules, agentLimit } },
});

let drive: ReturnType<typeof createMemoryFiles>;
let log: SharedLog;

function createComputer(name: string) {
  const bus = createMemoryBus();
  const board = createBoardService(bus);
  const notes = new SyncNotes();
  bus.follow(notes);
  bus.record({ type: 'computer.named', version: 1, projectId: 'app', payload: { name } });
  const sync = () => exchangeEvents(log, bus);
  const read = () => board.read(projectId).tasks;
  return { id: bus.saved.deviceId, bus, board, notes, sync, read };
}
type TestComputer = ReturnType<typeof createComputer>;
let desk: TestComputer;
let laptop: TestComputer;

beforeEach(() => {
  // Before the computers, because each of them keeps the clock that it starts with.
  vi.useFakeTimers();
  drive = createMemoryFiles();
  log = new SharedLog(drive.files, randomBytes(32));
  desk = createComputer('DESK');
  laptop = createComputer('LAPTOP');
});

afterEach(() => {
  vi.useRealTimers();
});

async function shareTask() {
  const taskId = desk.board.add(projectId, task);
  await desk.sync();
  await laptop.sync();
  return { projectId, taskId };
}
const listLogFiles = () => [...drive.saved.values()].map(({ name }) => name);

it('shows the same on both computers after changes on each of them', async () => {
  const ref = await shareTask();
  desk.board.setPriority(ref, 'high');
  laptop.board.add(projectId, { ...task, title: 'From the laptop' });
  await desk.sync();
  await laptop.sync();
  await desk.sync();
  expect(laptop.read()).toHaveLength(2);
  expect(desk.read()).toEqual(laptop.read());
  expect(desk.notes.listConflicts()).toEqual([]);
});

it('puts what was done offline between the changes of the other computer', async () => {
  const ref = await shareTask();
  vi.advanceTimersByTime(1_000);
  laptop.board.setPriority(ref, 'medium');
  vi.advanceTimersByTime(1_000);
  desk.board.setPriority(ref, 'high');
  await desk.sync();
  await laptop.sync();
  await desk.sync();
  expect(desk.read()[0]?.priority).toBe('high');
  expect(laptop.read()[0]?.priority).toBe('high');
  const conflict = { projectId, about: 'priority', taskId: ref.taskId, usedFrom: 'DESK' };
  expect(laptop.notes.listConflicts()).toEqual([conflict]);
  expect(desk.notes.listConflicts()).toEqual([conflict]);
  desk.bus.record({ type: 'conflict.seen', version: 1, projectId: 'app', payload: {} });
  await desk.sync();
  await laptop.sync();
  expect(laptop.notes.listConflicts()).toEqual([]);
});

it('finds a conflict only when the values differ', async () => {
  await shareTask();
  desk.bus.record(setRules(4));
  laptop.bus.record(setRules(4));
  await desk.sync();
  await laptop.sync();
  expect(laptop.notes.listConflicts()).toEqual([]);
  await desk.sync();
  desk.bus.record(setRules(2));
  vi.advanceTimersByTime(1_000);
  laptop.bus.record(setRules(3));
  await laptop.sync();
  await desk.sync();
  expect(desk.notes.listConflicts()).toMatchObject([{ about: 'rules', usedFrom: 'LAPTOP' }]);
});

it('does not take a task back that has moved on elsewhere', async () => {
  const ref = await shareTask();
  vi.advanceTimersByTime(1_000);
  desk.board.move(ref, 'todo');
  desk.board.move(ref, 'running');
  vi.advanceTimersByTime(1_000);
  laptop.board.move(ref, 'todo');
  await desk.sync();
  await laptop.sync();
  await desk.sync();
  expect(desk.read()[0]?.status).toBe('running');
  expect(laptop.read()[0]?.status).toBe('running');
});

it('writes only its own files and never an old one again', async () => {
  const ref = await shareTask();
  for (let index = 0; index < PART_SIZE; index += 1) {
    desk.board.setPriority(ref, index % 2 ? 'low' : 'high');
  }
  await desk.sync();
  const own = listLogFiles().filter((name) => name.includes(desk.id));
  expect(own).toHaveLength(2);
  const write = vi.spyOn(drive.files, 'write');
  desk.board.setPriority(ref, 'medium');
  await desk.sync();
  expect(write).toHaveBeenCalledTimes(1);
  expect(listLogFiles().filter((name) => name.includes(desk.id))).toHaveLength(2);
  write.mockClear();
  await laptop.sync();
  expect(write).not.toHaveBeenCalled();
  expect(laptop.read()[0]?.priority).toBe('medium');
});

it('reads only what is new', async () => {
  await shareTask();
  const read = vi.spyOn(drive.files, 'read');
  await laptop.sync();
  expect(read).not.toHaveBeenCalled();
});

it('hides everything except how much there is', async () => {
  await shareTask();
  const content = JSON.stringify([...drive.saved.values()]);
  expect(content).not.toContain('Cart crash');
  expect(content).not.toContain('DESK');
});

it('refuses a file that was put in the place of another', async () => {
  await shareTask();
  const [one, two] = [...drive.saved.values()];
  if (one && two) [one.text, two.text] = [two.text, one.text];
  const other = createComputer('OTHER');
  await expect(other.sync()).rejects.toThrow('wrong_password');
  expect(other.read()).toEqual([]);
});

it('waits with events of a newer app but goes on sharing its own', async () => {
  await shareTask();
  const future = {
    id: randomUUID(),
    projectId,
    deviceId: desk.id,
    createdAt: new Date().toISOString(),
    type: 'task.painted',
    version: 1,
    payload: {},
  };
  desk.board.add(projectId, { ...task, title: 'Second' });
  vi.spyOn(desk.bus.saved, 'readPart').mockImplementationOnce(() => []);
  vi.spyOn(desk.bus.saved, 'copyPart').mockImplementationOnce(() => [{}, {}, {}, future]);
  await desk.sync();
  laptop.board.add(projectId, { ...task, title: 'From the laptop' });
  expect(await laptop.sync()).toEqual({ hasNewer: true });
  await desk.sync();
  expect(desk.read().map(({ title }) => title)).toContain('From the laptop');
});

it('keeps what a lost computer wrote when the key changes', async () => {
  await shareTask();
  const nextKey = randomBytes(32);
  await log.copyTo(nextKey);
  log = new SharedLog(drive.files, nextKey);
  await removeOtherKeys(drive.files, nextKey);
  const other = createComputer('OTHER');
  await other.sync();
  expect(other.read()).toHaveLength(1);
  expect(new Set(listLogFiles().map((name) => name.split('.')[1])).size).toBe(1);
});
