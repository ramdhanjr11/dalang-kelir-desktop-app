import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { openDatabase } from '../../src/main/platform/database';
import { createEventLog } from '../../src/main/platform/event-log';
import { migrations } from '../../src/main/platform/migrations';
import type { NewEvent } from '../../src/shared/events';

let folder: string;
let path: string;
const opened: DatabaseSync[] = [];

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'dalang-kelir-'));
  path = join(folder, 'store.sqlite');
});

afterEach(() => {
  opened.splice(0).forEach((database) => {
    if (database.isOpen) database.close();
  });
  rmSync(folder, { recursive: true, force: true });
});

function open(versions: readonly string[] = migrations): DatabaseSync {
  const database = openDatabase(path, versions);
  opened.push(database);
  return database;
}

const addTask = (title: string): NewEvent => ({
  type: 'task.added',
  version: 1,
  projectId: 'store',
  payload: {
    taskId: title,
    title,
    description: '',
    status: 'todo',
    priority: 'high',
    source: { kind: 'local', by: 'Dalang' },
  },
});

it('returns the same events, in order, after reopening', () => {
  const first = open();
  const saved = createEventLog(first).append([addTask('one'), addTask('two')]);
  first.close();

  const log = createEventLog(open());
  const [third] = log.append([addTask('three')]);
  expect(log.readAll()).toEqual([...saved, third]);
  expect(new Set(log.readAll().map((event) => event.deviceId)).size).toBe(1);
});

it('saves nothing when one event of a change is wrong', () => {
  const log = createEventLog(open());
  expect(() => log.append([addTask('one'), addTask('')])).toThrow();
  expect(log.readAll()).toEqual([]);
});

it('never writes a key to the store', () => {
  const key = `ghp_${'x1'.repeat(20)}`;
  const database = open();
  createEventLog(database).append([addTask(`Push with ${key}`)]);
  expect(JSON.stringify(database.prepare('SELECT * FROM events').all())).not.toContain(key);
});

it('refuses to edit or delete saved events', () => {
  const database = open();
  createEventLog(database).append([addTask('one')]);
  expect(() => {
    database.exec(`UPDATE events SET payload = '{}'`);
  }).toThrow('Events are never edited');
  expect(() => {
    database.exec('DELETE FROM events');
  }).toThrow('Events are never deleted');
});

it('keeps old data when the store is upgraded', () => {
  const old = open();
  const saved = createEventLog(old).append([addTask('one')]);
  old.close();

  const upgraded = open([...migrations, 'CREATE TABLE settings (name TEXT PRIMARY KEY) STRICT']);
  expect(createEventLog(upgraded).readAll()).toEqual(saved);
  expect(upgraded.prepare('SELECT count(*) AS count FROM settings').get()?.['count']).toBe(0);
});

it('changes nothing when an upgrade fails', () => {
  const old = open();
  const saved = createEventLog(old).append([addTask('one')]);
  old.close();

  const broken = 'CREATE TABLE half (id TEXT); INSERT INTO missing VALUES (1)';
  expect(() => open([...migrations, broken])).toThrow('missing');
  const database = open();
  expect(createEventLog(database).readAll()).toEqual(saved);
  expect(database.prepare(`SELECT name FROM sqlite_schema WHERE name = 'half'`).get()).toBe(
    undefined,
  );
});

it('refuses a store from a newer version', () => {
  open([...migrations, 'CREATE TABLE later (id TEXT)']).close();
  expect(() => open()).toThrow('newer Dalang Kelir');
});
