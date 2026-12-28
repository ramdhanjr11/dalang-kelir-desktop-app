import { expect, it } from 'vitest';
import { REMOVED, removeSecretsFrom } from './remove-secrets';

const filler = 'x1'.repeat(20);

// Built from parts, so that secret scanners do not mistake these examples for real keys.
it.each([
  ['a GitHub token', `ghp_${filler}`],
  ['a fine-grained GitHub token', `github_pat_${filler}`],
  ['a GitLab token', `glpat-${filler}`],
  ['an Anthropic key', `sk-ant-${filler}`],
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

it('leaves ordinary content alone', () => {
  const content = { text: 'Fix the task-list at https://example.com:8080/a@b', count: 3, on: true };
  expect(removeSecretsFrom(content)).toEqual(content);
});
