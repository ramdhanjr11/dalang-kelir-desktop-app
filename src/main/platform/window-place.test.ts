import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { fitWindow, readPlace } from './window-place';

const laptop = { x: 0, y: 0, width: 1366, height: 728 };
const large = { x: 0, y: 0, width: 2560, height: 1400 };
const place = { x: 100, y: 50, width: 1500, height: 900, isMaximized: false };
let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'dalang-window-'));
});
afterEach(() => {
  rmSync(folder, { recursive: true });
});

it('fits the first window on a small screen, and centres it on a large one', () => {
  expect(fitWindow(undefined, laptop)).toEqual({ x: 43, y: 0, width: 1280, height: 728 });
  expect(fitWindow(undefined, large)).toEqual({ x: 640, y: 270, width: 1280, height: 860 });
});

it('keeps the place, unless it is no longer on the screen', () => {
  expect(fitWindow(place, large)).toEqual({ x: 100, y: 50, width: 1500, height: 900 });
  expect(fitWindow(place, laptop)).toEqual({ x: 0, y: 0, width: 1366, height: 728 });
  expect(fitWindow({ ...place, x: 4000 }, large).x).toBe(1060);
});

it('starts fresh without a file or with a broken one', () => {
  const path = join(folder, 'window.json');
  expect(readPlace(path)).toBeUndefined();
  writeFileSync(path, '{"x": "left"}');
  expect(readPlace(path)).toBeUndefined();
  writeFileSync(path, JSON.stringify(place));
  expect(readPlace(path)).toEqual(place);
});
