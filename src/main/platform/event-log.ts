import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { eventContentSchema, type AppEvent, type NewEvent } from '../../shared/events';
import { inTransaction } from './database';
import { createEventIds } from './event-ids';
import { removeSecretsFrom } from './remove-secrets';

export interface EventLog {
  /** Names this computer in every event. */
  readonly deviceId: string;
  /** Saves all the events or none of them. They are safe on disk when this returns. */
  append: (events: readonly NewEvent[]) => AppEvent[];
  /** Every event, oldest first. */
  readAll: () => AppEvent[];
}

function readDeviceId(database: DatabaseSync): string {
  const saved = database.prepare('SELECT id FROM device').get()?.['id'];
  if (typeof saved === 'string') return saved;
  const id = randomUUID();
  database.prepare('INSERT INTO device (id) VALUES (?)').run(id);
  return id;
}

function parseRow(row: Record<string, unknown>): AppEvent {
  const content = eventContentSchema.safeParse({
    type: row['type'],
    version: row['version'],
    payload: JSON.parse(String(row['payload'])) as unknown,
  });
  if (!content.success) {
    throw new Error(`The saved event ${String(row['id'])} cannot be read.`, {
      cause: content.error,
    });
  }
  return {
    ...content.data,
    id: String(row['id']),
    projectId: String(row['project_id']),
    deviceId: String(row['device_id']),
    createdAt: String(row['created_at']),
  };
}

export function createEventLog(database: DatabaseSync, now: () => number = Date.now): EventLog {
  const deviceId = readDeviceId(database);
  const lastId = database.prepare('SELECT max(id) AS id FROM events').get()?.['id'];
  const createId = createEventIds(typeof lastId === 'string' ? lastId : undefined);
  const insert = database.prepare(
    `INSERT INTO events (id, project_id, device_id, type, version, payload, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const selectAll = database.prepare('SELECT * FROM events ORDER BY id');

  const save = ({ projectId, ...event }: NewEvent): AppEvent => {
    const content = eventContentSchema.parse(removeSecretsFrom(event));
    const time = now();
    const createdAt = new Date(time).toISOString();
    const saved = { ...content, id: createId(time), projectId, deviceId, createdAt };
    const { type, version } = content;
    const payload = JSON.stringify(content.payload);
    insert.run(saved.id, projectId, deviceId, type, version, payload, createdAt);
    return saved;
  };

  return {
    deviceId,
    append: (events) => inTransaction(database, () => events.map(save)),
    readAll: () => selectAll.all().map(parseRow),
  };
}
