import { expect, it } from 'vitest';
import { findRepository } from './find-repository';

it.each([
  'https://github.com/me/online-store.git',
  'https://github.com/me/online-store',
  'https://someone@github.com/me/online-store.git',
  'git@github.com:me/online-store.git',
  'ssh://git@github.com/me/online-store.git',
])('finds the repository in %s', (remote) => {
  expect(findRepository(remote, 'https://github.com')).toBe('me/online-store');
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
  expect(findRepository(remote, 'https://github.com')).toBeUndefined();
});

it.each([
  'https://git.example.com/team/web/store.git',
  'git@git.example.com:team/web/store.git',
  'ssh://git@git.example.com:2222/team/web/store.git',
])('finds a project in groups at a GitLab of the user in %s', (remote) => {
  expect(findRepository(remote, 'https://git.example.com')).toBe('team/web/store');
  expect(findRepository(remote, 'https://gitlab.com')).toBeUndefined();
});
