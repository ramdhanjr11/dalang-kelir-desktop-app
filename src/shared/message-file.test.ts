import { expect, it } from 'vitest';
import { messageFileSchema, TEXT_LIMIT } from './message-file';

const accepts = (file: unknown) => messageFileSchema.safeParse(file).success;

it('takes text and known pictures only', () => {
  expect(accepts({ kind: 'text', name: 'log.txt', text: 'Hello' })).toBe(true);
  expect(accepts({ kind: 'image', name: 'a.png', type: 'image/png', data: 'AAAA' })).toBe(true);
  expect(accepts({ kind: 'image', name: 'a.svg', type: 'image/svg+xml', data: 'AAAA' })).toBe(
    false,
  );
  expect(accepts({ kind: 'image', name: 'a.png', type: 'image/png', data: '<b>' })).toBe(false);
});

it.each(['.env', '.ENV.local', '.env. ', 'id_rsa', 'server.pem', '.npmrc'])(
  'refuses %s',
  (name) => {
    expect(accepts({ kind: 'text', name, text: 'Hello' })).toBe(false);
  },
);

it('refuses a text that is too long', () => {
  expect(accepts({ kind: 'text', name: 'a.txt', text: 'a'.repeat(TEXT_LIMIT + 1) })).toBe(false);
});
