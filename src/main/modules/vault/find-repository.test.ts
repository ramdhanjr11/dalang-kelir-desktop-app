import { expect, it } from 'vitest';
import { findRepository } from './find-repository';

it.each([
  'https://github.com/me/online-store.git',
  'https://github.com/me/online-store',
  'https://someone@github.com/me/online-store.git',
  'git@github.com:me/online-store.git',
  'ssh://git@github.com/me/online-store.git',
])('finds the repository in %s', (remote) => {
  expect(findRepository(remote)).toBe('me/online-store');
});

it.each([
  '',
  'https://gitlab.com/me/online-store.git',
  'https://github.com.example.com/me/online-store',
  'https://example.com/github.com/me/online-store',
  'https://github.com/me/..',
  'https://github.com/me/store/extra',
  'C:/store',
])('refuses %s', (remote) => {
  expect(findRepository(remote)).toBeUndefined();
});
