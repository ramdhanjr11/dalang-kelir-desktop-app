import { expect, it } from 'vitest';
import { REMOVED, removeSecretsFrom } from './remove-secrets';

const filler = 'x1'.repeat(20);

// Built from parts, so that secret scanners do not mistake these examples for real keys.
it.each([
  ['a GitHub token', `ghp_${filler}`],
  ['a fine-grained GitHub token', `github_pat_${filler}`],
  ['a GitLab token', `glpat-${filler}`],
  ['an Anthropic key', `sk-ant-${filler}`],
  ['a web token', `eyJ${filler}.eyJ${filler}.${filler}-_`],
  ['an AWS key', `AKIA${'A1'.repeat(8)}`],
  [
    'a private key',
    `-----BEGIN OPENSSH PRIVATE KEY-----\n${filler}\n-----END OPENSSH PRIVATE KEY-----`,
  ],
])('removes %s at any depth', (_name, secret) => {
  expect(removeSecretsFrom({ list: [{ text: `Use ${secret} please` }] })).toEqual({
    list: [{ text: `Use ${REMOVED} please` }],
  });
});

it('removes the password from an address', () => {
  expect(removeSecretsFrom(`https://me:${filler}@example.com/repo`)).toBe(
    `https://me:${REMOVED}@example.com/repo`,
  );
});

it('finds a web token wherever it starts', () => {
  const token = `eyJ${filler}.${filler}.${filler}`;
  expect(removeSecretsFrom(`a.b-${token}.c, ${token} and eyJ.${token}`)).toBe(
    `a.b-${REMOVED}.c, ${REMOVED} and eyJ.${REMOVED}`,
  );
  expect(removeSecretsFrom(`eyJ${filler}.${filler}`)).toBe(`eyJ${filler}.${filler}`);
});

it('stays fast on unusual text', () => {
  const pieces = [
    'eyJ-',
    'eyJ-abcdefghij.',
    'a.',
    'a',
    '-',
    'sk-',
    'gho_',
    '://a:',
    ':',
    'glpat-',
    'AIza',
  ];
  const start = performance.now();
  for (const piece of pieces) removeSecretsFrom(piece.repeat(200_000 / piece.length));
  removeSecretsFrom('-----BEGIN '.repeat(20_000));
  expect(performance.now() - start).toBeLessThan(2_000);
});

it('leaves ordinary content alone', () => {
  const content = { text: 'Fix the task-list at https://example.com:8080/a@b', count: 3, on: true };
  expect(removeSecretsFrom(content)).toEqual(content);
});
