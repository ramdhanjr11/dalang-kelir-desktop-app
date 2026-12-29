import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { eventContentSchema, type AppEvent, type NewEvent } from '../../shared/events';
import { inTransaction } from './database';
import { createEventIds } from './event-ids';
import { removeSecretsFrom } from './remove-secrets';

/** Damaged, or from a newer version of the app. It stays saved as it is. */
export interface UnreadableEvent {
  isUnreadable: true;
  id: string;
  type: string;
  projectId: string;
  deviceId: string;
  createdAt: string;
}

export type SavedEvent = AppEvent | UnreadableEvent;

export const isReadable = (event: SavedEvent): event is AppEvent => !('isUnreadable' in event);

export interface EventLog {
  /** Names this computer in every event. */
  readonly deviceId: string;
  /** Saves all the events or none of them. They are safe on disk when this returns. */
  append: (events: readonly NewEvent[]) => AppEvent[];
  /** Every event, oldest first. */
  readAll: () => SavedEvent[];
  /** How many events of this computer are here. */
  count: (deviceId: string) => number;
  /** Some events of this computer, oldest first, without unreadable ones. */
  readPart: (deviceId: string, part: Part) => AppEvent[];
  /** The same part exactly as it is saved, so another computer gets the unreadable ones too. */
  copyPart: (deviceId: string, part: Part) => unknown[];
  /** Saves events of other computers and skips the ones that are already here. */
  merge: (events: readonly AppEvent[]) => Merged;
}

interface Part {
  start: number;
  size: number;
}

export interface Merged {
  added: AppEvent[];
  /** They all come after what was here before. */
  areLast: boolean;
}

function readDeviceId(database: DatabaseSync): string {
  const saved = database.prepare('SELECT id FROM device').get()?.['id'];
  if (typeof saved === 'string') return saved;
  const id = randomUUID();
  database.prepare('INSERT INTO device (id) VALUES (?)').run(id);
  return id;
}

type Row = Record<string, unknown>;

/** Damaged text stays text. */
function parsePayload(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const readOrigin = (row: Row) => ({
  id: String(row['id']),
  projectId: String(row['project_id']),
  deviceId: String(row['device_id']),
  createdAt: String(row['created_at']),
});

const readContent = ({ type, version, payload }: Row) => ({
  type,
  version,
  payload: parsePayload(String(payload)),
});

function parseRow(row: Row): SavedEvent {
  const { success, data } = eventContentSchema.safeParse(readContent(row));
  const origin = readOrigin(row);
  if (success) return { ...data, ...origin };
  return { isUnreadable: true, type: String(row['type']), ...origin };
}

function createStatements(database: DatabaseSync) {
  const selectLast = database.prepare('SELECT max(id) AS id FROM events');
  const readLastId = () => {
    const id = selectLast.get()?.['id'];
    return typeof id === 'string' ? id : undefined;
  };
  const insert = database.prepare(
    `INSERT OR IGNORE INTO events (id, project_id, device_id, type, version, payload, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const selectAll = database.prepare('SELECT * FROM events ORDER BY id');
  const selectCount = database.prepare('SELECT count(*) AS count FROM events WHERE device_id = ?');
  const selectPart = database.prepare(
    'SELECT * FROM events WHERE device_id = ? ORDER BY id LIMIT ? OFFSET ?',
  );

  /** Returns whether it was new. */
  const write = ({ id, projectId, createdAt, type, version, payload, ...event }: AppEvent) => {
    const text = JSON.stringify(payload);
    return insert.run(id, projectId, event.deviceId, type, version, text, createdAt).changes === 1;
  };

  return { selectAll, selectCount, selectPart, readLastId, write };
}

export function createEventLog(database: DatabaseSync, now: () => number = Date.now): EventLog {
  const deviceId = readDeviceId(database);
  const { selectAll, selectCount, selectPart, readLastId, write } = createStatements(database);
  let createId = createEventIds(readLastId());
  const save = ({ projectId, ...event }: NewEvent): AppEvent => {
    const content = eventContentSchema.parse(removeSecretsFrom(event));
    const time = now();
    const createdAt = new Date(time).toISOString();
    const saved = { ...content, id: createId(time), projectId, deviceId, createdAt };
    if (!write(saved)) throw new Error('An event could not be saved.');
    return saved;
  };

  const merge = (events: readonly AppEvent[]): Merged => {
    const lastId = readLastId() ?? '';
    const added = inTransaction(database, () => events.filter((event) => write(event)));
    added.sort((one, other) => (one.id < other.id ? -1 : 1));
    // What happens here from now on comes after what was just learned.
    createId = createEventIds(readLastId());
    return { added, areLast: (added[0]?.id ?? '') > lastId };
  };

  return {
    deviceId,
    append: (events) => inTransaction(database, () => events.map(save)),
    readAll: () => selectAll.all().map(parseRow),
    count: (device) => Number(selectCount.get(device)?.['count'] ?? 0),
    readPart: (device, { start, size }) =>
      selectPart.all(device, size, start).map(parseRow).filter(isReadable),
    copyPart: (device, { start, size }) =>
      selectPart
        .all(device, size, start)
        .map((row) => ({ ...readContent(row), ...readOrigin(row) })),
    merge,
  };
}
