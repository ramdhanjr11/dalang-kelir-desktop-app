import { DatabaseSync } from 'node:sqlite';

/** Runs every write inside `work`, or none of them. */
export function inTransaction<Result>(database: DatabaseSync, work: () => Result): Result {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function readVersion(database: DatabaseSync): number {
  return Number(database.prepare('PRAGMA user_version').get()?.['user_version']);
}

function upgrade(database: DatabaseSync, migrations: readonly string[]): void {
  const current = readVersion(database);
  if (current > migrations.length) {
    throw new Error('The saved data comes from a newer Dalang Kelir. Install the newest version.');
  }
  migrations.slice(current).forEach((migration, index) => {
    inTransaction(database, () => {
      database.exec(migration);
      database.exec(`PRAGMA user_version = ${String(current + index + 1)}`);
    });
  });
}

/** Opens the store and applies each migration that it has not had yet, in order. */
export function openDatabase(path: string, migrations: readonly string[]): DatabaseSync {
  const database = new DatabaseSync(path);
  try {
    // FULL makes a finished change survive a power cut, not only a crash of the app.
    database.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;');
    upgrade(database, migrations);
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}
