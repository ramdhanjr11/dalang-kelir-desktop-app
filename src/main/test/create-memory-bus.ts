import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../platform/database';
import { createEventBus, type EventBus } from '../platform/event-bus';
import { createEventLog } from '../platform/event-log';
import { migrations } from '../platform/migrations';

/** A real event log that lives only as long as the test. */
export function createMemoryBus(
  database: DatabaseSync = openDatabase(':memory:', migrations),
): EventBus {
  return createEventBus(createEventLog(database));
}
