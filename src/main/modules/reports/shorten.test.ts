import { expect, it } from 'vitest';
import { shorten } from './shorten';

it('keeps a short text on one line', () => {
  expect(shorten(' Sign-in works.\n\nTested. ')).toBe('Sign-in works. Tested.');
});

it('cuts after a whole sentence, or else after a whole word', () => {
  expect(shorten('It works. The rest is a long story.', 20)).toBe('It works.');
  expect(shorten('This has no end in sight at all', 20)).toBe('This has no end in…');
  expect(shorten('a'.repeat(50), 20).length).toBeLessThanOrEqual(20);
});
