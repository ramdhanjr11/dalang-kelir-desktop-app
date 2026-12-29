import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RECOVERED } from '../../shared/request-names';
import { leaveSplash } from './splash';

const entering = Promise.withResolvers<undefined>();
const animate = vi.fn(() => ({ finished: Promise.resolve() }));

beforeEach(() => {
  const splash = document.createElement('div');
  splash.id = 'splash';
  // jsdom has no animations.
  Object.assign(splash, { getAnimations: () => [{ finished: entering.promise }], animate });
  document.body.append(splash);
});

afterEach(() => {
  location.hash = '';
  document.getElementById('splash')?.remove();
  animate.mockClear();
});

const getSplash = () => document.getElementById('splash');

it('goes away at once after a crash', async () => {
  location.hash = RECOVERED;
  await leaveSplash();
  expect(getSplash()).toBeNull();
  expect(animate).not.toHaveBeenCalled();
});

it('finishes its movement before it goes away', async () => {
  const left = leaveSplash();
  await Promise.resolve();
  expect(animate).not.toHaveBeenCalled();
  entering.resolve(undefined);
  await left;
  expect(animate).toHaveBeenCalledOnce();
  expect(getSplash()).toBeNull();
});
