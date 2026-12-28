import { expect, it } from 'vitest';
import { createEventIds } from './event-ids';

it('creates valid version 7 UUIDs', () => {
  expect(createEventIds()(Date.now())).toMatch(
    /^[\da-f]{8}-[\da-f]{4}-7[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/,
  );
});

it('keeps the order within one millisecond, past the counter limit', () => {
  const createId = createEventIds();
  const ids = Array.from({ length: 10_000 }, () => createId(1_000));
  expect(ids).toEqual([...new Set(ids)].sort());
});

it('continues after the last saved id when the clock is set back', () => {
  const last = createEventIds()(2_000_000);
  expect(createEventIds(last)(1_000) > last).toBe(true);
});
