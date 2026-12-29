import { expect, it } from 'vitest';
import { BADGE_SIZE, drawBadge } from './draw-badge';

const pixel = (badge: Buffer, x: number, y: number) =>
  badge.readUInt32BE((y * BADGE_SIZE + x) * 4).toString(16);

it('draws a round badge with a readable number', () => {
  const badge = drawBadge(1);
  expect(badge).toHaveLength(BADGE_SIZE ** 2 * 4);
  expect(pixel(badge, 0, 0)).toBe('0');
  expect(pixel(badge, 16, 2)).not.toBe('0');
  expect(pixel(badge, 16, 16)).not.toBe(pixel(badge, 16, 2));
});

it('shows more than nine the same way', () => {
  expect(drawBadge(10).equals(drawBadge(250))).toBe(true);
  expect(drawBadge(9).equals(drawBadge(10))).toBe(false);
});
