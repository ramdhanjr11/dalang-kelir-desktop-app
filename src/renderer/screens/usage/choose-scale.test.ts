import { expect, it } from 'vitest';
import { chooseScale } from './choose-scale';

it.each([
  { highest: 9, step: 1, lines: [0, 5, 10] },
  { highest: 20, step: 0.01, lines: [0, 5, 10, 15, 20] },
  { highest: 2, step: 1, lines: [0, 1, 2] },
  { highest: 0, step: 1, lines: [0, 1] },
])('covers $highest with round values', ({ highest, step, lines }) => {
  expect(chooseScale(highest, step)).toEqual(lines);
});

it('covers small amounts too', () => {
  const lines = chooseScale(0.07, 0.01);
  expect(lines.at(-1)).toBeGreaterThanOrEqual(0.07);
  expect(lines.length).toBeLessThanOrEqual(5);
});
