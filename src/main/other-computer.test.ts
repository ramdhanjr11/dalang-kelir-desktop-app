import { expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import type { AppEvent } from '../shared/events';
import { createAgentSetup } from './test/create-agent-setup';

/** Makes everything of this setup look as if it came from another computer. */
function copyToAnother(from: ReturnType<typeof createAgentSetup>) {
  const { deviceId, count, readPart } = from.bus.saved;
  const events = readPart(deviceId, { start: 0, size: count(deviceId) });
  const elsewhere = createAgentSetup();
  elsewhere.bus.merge(events);
  return elsewhere;
}

it('shows a project of another computer but never runs its agents', async () => {
  const first = createAgentSetup();
  const ref = first.addTask('Cart crash');
  const second = copyToAnother(first);
  expect(second.board.get(ref).title).toBe('Cart crash');
  expect(second.projects.findHome(ref.projectId)).toEqual({
    computerId: first.bus.saved.deviceId,
    isHere: false,
    isReleased: false,
    sent: [],
  });
  await expect(second.supervisor.start(ref)).rejects.toThrow('other_computer');
  await expect(second.supervisor.handOver(ref, 'model')).rejects.toThrow('other_computer');
  await expect(second.work.listChanges(ref)).rejects.toThrow('other_computer');
  expect(() => {
    second.dalang.say(ref.projectId, 'Hello');
  }).toThrow('other_computer');
  await expect(first.supervisor.start(ref)).resolves.toBeUndefined();
});

it('leaves running tasks and schedules of another computer alone', async () => {
  vi.useFakeTimers();
  const first = createAgentSetup();
  const ref = first.addTask('Running');
  await first.supervisor.start(ref);
  const later = first.addTask('Later');
  const at = new Date(Date.now() + 60_000).toISOString();
  first.schedules.add(later.projectId, { kind: 'once', taskId: later.taskId, at });
  const second = copyToAnother(first);
  second.supervisor.recoverAll();
  expect(second.board.get(ref).status).toBe('running');
  vi.advanceTimersByTime(90_000);
  const before = second.bus.saved.count(second.bus.saved.deviceId);
  second.schedules.recover();
  second.schedules.hold();
  await second.schedules.check();
  expect(second.bus.saved.count(second.bus.saved.deviceId)).toBe(before);
  vi.useRealTimers();
});

it('builds everything again when an event belongs between earlier ones', () => {
  const setup = createAgentSetup();
  const ref = setup.addTask('Second');
  const { bus, board, inbox, usage, reports, spending } = setup;
  const read = () => ({
    tasks: board.read(ref.projectId),
    inbox: inbox.read(),
    usage: usage.read('7'),
    report: reports.read(new Date().toISOString().slice(0, 10)).groups,
    spent: spending.read(ref.projectId),
  });
  const before = read();
  const early: AppEvent = {
    id: '00000000-0001-7000-8000-000000000000',
    deviceId: randomUUID(),
    createdAt: '2020-01-01T00:00:00.000Z',
    projectId: 'other',
    type: 'project.added',
    version: 1,
    payload: { name: 'Earlier', folder: 'C:/earlier' },
  };
  bus.merge([early]);
  bus.merge([early]);
  expect(setup.projects.list().map(({ name }) => name)).toEqual(['Earlier', 'Store']);
  const after = read();
  expect(after.tasks).toEqual(before.tasks);
  expect(after.inbox).toEqual(before.inbox);
  expect(after.report).toEqual(before.report);
  expect(after.spent).toBe(before.spent);
});
