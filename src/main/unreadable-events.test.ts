import type { DatabaseSync } from 'node:sqlite';
import { expect, it, vi } from 'vitest';
import { openDatabase } from './platform/database';
import { migrations } from './platform/migrations';
import { createAgentSetup } from './test/create-agent-setup';

type Row = Record<string, string | number>;
const day = new Date().toLocaleDateString('sv');

/** The same store, with other text in one of its events. */
function copyWith(database: DatabaseSync, changed: string, change: Row): DatabaseSync {
  const copy = openDatabase(':memory:', migrations);
  const device = String(database.prepare('SELECT id FROM device').get()?.['id']);
  copy.prepare('INSERT INTO device (id) VALUES (?)').run(device);
  for (const saved of database.prepare('SELECT * FROM events ORDER BY id').all()) {
    const row = { ...(saved as Row), ...(saved['id'] === changed && change) };
    const names = Object.keys(row);
    const places = names.map(() => '?').join(', ');
    copy
      .prepare(`INSERT INTO events (${names.join(', ')}) VALUES (${places})`)
      .run(...Object.values(row));
  }
  return copy;
}

const listRows = (database: DatabaseSync) =>
  database.prepare('SELECT id, type FROM events ORDER BY id').all() as {
    id: string;
    type: string;
  }[];

async function createHistory() {
  const setup = createAgentSetup();
  const { projectId, permissions, schedules, supervisor, dalang, board, rules } = setup;
  permissions.set(projectId, 'push', 'ask');
  permissions.set(projectId, 'push', 'deny');
  rules.set(projectId, { ...rules.read(projectId), agentLimit: 1 });
  const [first, second, third] = ['One', 'Two', 'Three'].map((title) => setup.addTask(title));
  if (!first || !second || !third) throw new Error('A task is missing.');
  const at = new Date(Date.now() + 60_000).toISOString();
  schedules.add(projectId, { kind: 'once', taskId: second.taskId, at });
  schedules.add(projectId, { kind: 'after', taskId: third.taskId, afterTaskId: first.taskId });
  dalang.say(projectId, 'Hello');
  await supervisor.start(first);
  board.setPriority(second, 'high');
  return setup;
}

/** Everything that happens by itself or that a screen shows when the app opens. */
async function open(database: DatabaseSync) {
  const app = createAgentSetup(database, { hasProject: false });
  app.supervisor.recoverAll();
  app.schedules.recover();
  await app.schedules.check();
  for (const { id } of app.projects.list()) {
    app.board.read(id);
    app.board.readFinished(id);
    app.schedules.read(id);
    app.reports.read(day);
    app.projects.findHome(id);
  }
  app.inbox.read();
  app.usage.read('7');
  app.accounts.list();
  return app;
}

it('opens whichever saved event is damaged', async () => {
  const { database } = await createHistory();
  const rows = listRows(database);
  expect(rows.length).toBeGreaterThan(12);
  for (const { id, type } of rows) {
    const app = await open(copyWith(database, id, { payload: '{"cut' })).catch((error: unknown) => {
      throw new Error(`With a damaged ${type}`, { cause: error });
    });
    expect(app.bus.countUnreadable(), type).toBe(1);
  }
});

it('keeps an event of a newer version and shares it as it is', async () => {
  const { database } = await createHistory();
  const { id } = listRows(database).at(-1) ?? { id: '' };
  const newer = { type: 'task.painted', version: 7, payload: '{"color":"red"}' };
  const { bus } = await open(copyWith(database, id, newer));
  const { deviceId, count, copyPart, readPart } = bus.saved;
  const all = { start: 0, size: count(deviceId) };
  expect(copyPart(deviceId, all)).toContainEqual(
    expect.objectContaining({ id, type: 'task.painted', version: 7, payload: { color: 'red' } }),
  );
  expect(readPart(deviceId, all)).toHaveLength(all.size - 1);
});

it('allows nothing that a damaged event may have forbidden', async () => {
  const { database, projectId } = await createHistory();
  const damage = (type: string) => {
    const id = listRows(database).findLast((row) => row.type === type)?.id ?? '';
    return copyWith(database, id, { payload: 'damaged' });
  };
  const app = await open(damage('permission.set'));
  expect(app.permissions.read(projectId).push).toBe('deny');

  vi.useFakeTimers({ now: Date.now() + 90_000 });
  const later = await open(damage('schedule.added'));
  expect(later.schedules.countWaiting(projectId)).toBe(1);
  vi.useRealTimers();
});
