import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { openDatabase } from '../../../src/main/platform/database';
import { createEventLog } from '../../../src/main/platform/event-log';
import { migrations } from '../../../src/main/platform/migrations';
import { EVENTS_PER_CHANGE } from './writer';

let folder: string;

beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), 'dalang-kelir-crash-'));
  await build({
    configFile: false,
    logLevel: 'error',
    ssr: { noExternal: true },
    build: { ssr: join(__dirname, 'writer.ts'), outDir: folder, emptyOutDir: false },
  });
});

afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

/** Kills the writer after a number of reports and returns the last change it reported. */
async function killWriter(path: string, mode: 'loop' | 'half', reports: number): Promise<number> {
  const writer = fork(join(folder, 'writer.mjs'), [path, mode]);
  let last = 0;
  let count = 0;
  writer.on('message', (change) => {
    last = Number(change);
    count += 1;
    if (count === reports) writer.kill('SIGKILL');
  });
  await once(writer, 'exit');
  expect(count).toBeGreaterThanOrEqual(reports);
  return last;
}

function countEventsPerChange(path: string): Map<string, number> {
  const database = openDatabase(path, migrations);
  const counts = new Map<string, number>();
  for (const { projectId } of createEventLog(database).readAll()) {
    counts.set(projectId, (counts.get(projectId) ?? 0) + 1);
  }
  database.close();
  return counts;
}

it.each([1, 7, 40])('loses and doubles nothing when killed after %i changes', async (reports) => {
  const path = join(folder, `loop-${String(reports)}.sqlite`);
  const lastReported = await killWriter(path, 'loop', reports);
  const counts = countEventsPerChange(path);

  for (let change = 1; change <= lastReported; change += 1) {
    expect(counts.get(String(change))).toBe(EVENTS_PER_CHANGE);
  }
  // A change that was not reported yet may exist, but only as a whole.
  expect([...counts.values()].every((count) => count === EVENTS_PER_CHANGE)).toBe(true);
});

it('drops a change that was only half written', async () => {
  const path = join(folder, 'half.sqlite');
  await killWriter(path, 'half', 1);
  expect(countEventsPerChange(path).size).toBe(0);
});
