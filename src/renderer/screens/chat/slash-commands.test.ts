import { expect, it } from 'vitest';
import { findSlash, readSlash } from './slash-commands';

it('finds commands only while the first word is typed', () => {
  expect(findSlash('/')).toHaveLength(10);
  expect(findSlash('/R')).toEqual(['report', 'rules']);
  expect(findSlash('/task Fix it')).toEqual([]);
  expect(findSlash('a /')).toEqual([]);
  expect(findSlash('')).toEqual([]);
});

it('reads a command, and leaves everything else a message', () => {
  expect(readSlash('/task Fix the sign-in ')).toEqual({ name: 'task', title: 'Fix the sign-in' });
  expect(readSlash('/STOP')).toEqual({ name: 'stop', title: '' });
  expect(readSlash('/stop using red')).toBeUndefined();
  expect(readSlash('/task One\nTwo')).toBeUndefined();
  expect(readSlash('/usr/bin is missing')).toBeUndefined();
  expect(readSlash('/unknown')).toBeUndefined();
});
