import { openDatabase } from '../../../src/main/platform/database';
import { createEventLog } from '../../../src/main/platform/event-log';
import { migrations } from '../../../src/main/platform/migrations';

export const EVENTS_PER_CHANGE = 3;

/** Keeps saving changes of three events and reports each one, until the test kills it. */
export function writeUntilKilled(path: string): void {
  const database = openDatabase(path, migrations);
  const log = createEventLog(database);
  let change = 0;

  const writeNext = () => {
    change += 1;
    log.append(
      Array.from({ length: EVENTS_PER_CHANGE }, () => ({
        type: 'project.added' as const,
        version: 1 as const,
        projectId: String(change),
        payload: { name: 'Store', folder: 'C:/store' },
      })),
    );
    process.send?.(change);
    setImmediate(writeNext);
  };
  writeNext();
}

/** Stops halfway through a change, with one event written and the change not finished. */
export function stopHalfway(path: string): void {
  const database = openDatabase(path, migrations);
  createEventLog(database);
  database.exec(`BEGIN IMMEDIATE;
    INSERT INTO events VALUES ('half', 'half', 'device', 'project.added', 1, '{}', '')`);
  process.send?.(0);
  setInterval(() => undefined, 1_000);
}

const [, , path, mode] = process.argv;
if (path && mode === 'loop') writeUntilKilled(path);
if (path && mode === 'half') stopHalfway(path);
