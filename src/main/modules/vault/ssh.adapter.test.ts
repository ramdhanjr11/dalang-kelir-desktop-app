import { expect, it } from 'vitest';
import { serverFolderSchema, serverSchema } from '../../../shared/server';
import { readFingerprint } from './fingerprint';
import { writeKnownHost, writeLookArguments, writeSshArguments } from './ssh-arguments';
import { findHostKey, findSshFailure, SERVER_CHANGED } from './ssh.adapter';

const server = { host: 'web.example.com', port: 2222, user: 'deploy' };
const hostKey = `ssh-ed25519 ${'A'.repeat(68)}`;
const place = { knownHosts: 'C:\\temp 1\\known_hosts', command: 'uptime' };

it('accepts only the confirmed server, and ignores the settings of the user', () => {
  const written = writeSshArguments(server, { hostKey }, place);
  expect(written.slice(0, 2)).toEqual(['-F', 'none']);
  expect(written).toContain('StrictHostKeyChecking=yes');
  expect(written).toContain('UserKnownHostsFile="C:/temp 1/known_hosts"');
  expect(written).toContain('ForwardAgent=no');
  expect(written).not.toContain('IdentitiesOnly=yes');
  expect(written.slice(-3)).toEqual(['--', 'web.example.com', 'uptime']);
  expect(writeKnownHost(server, hostKey)).toBe(`[web.example.com]:2222 ${hostKey}\n`);
  expect(writeKnownHost({ ...server, port: 22 }, hostKey)).toBe(`web.example.com ${hostKey}\n`);
});

it('uses only the key file that the user chose', () => {
  const written = writeSshArguments(server, { hostKey, keyFile: 'C:\\keys\\50%' }, place);
  expect(written).toContain('IdentitiesOnly=yes');
  expect(written).toContain('IdentityFile="C:/keys/50%%"');
});

it('looks at a server without a way to sign in', () => {
  const written = writeLookArguments(server, 'known_hosts');
  expect(written).toContain('PreferredAuthentications=none');
  expect(findHostKey(writeKnownHost(server, hostKey))).toBe(hostKey);
  expect(findHostKey('')).toBeUndefined();
});

it('shows a fingerprint in the same form as ssh', () => {
  expect(readFingerprint(hostKey)).toMatch(/^SHA256:[\w+/]{43}$/);
});

it.each([
  ['Host key verification failed.', SERVER_CHANGED],
  ['deploy@web: Permission denied (publickey).', 401],
  ['ssh: connect to host web port 22: Connection timed out', 0],
])('understands "%s"', (output, status) => {
  expect(findSshFailure({ exitCode: 255, output })?.status).toBe(status);
  expect(findSshFailure({ exitCode: 1, output })).toBeUndefined();
});

it.each([
  { host: '-oProxyCommand=x' },
  { host: 'a b' },
  { user: '-l' },
  { user: 'a@b' },
  { port: 0 },
])('refuses the server %o', (change) => {
  expect(serverSchema.safeParse({ ...server, ...change }).success).toBe(false);
});

it('accepts one full folder, never all of the server', () => {
  expect(serverFolderSchema.parse('/srv/my store/')).toBe('/srv/my store');
  for (const wrong of ['/', '//', 'srv', '/srv/../etc', '/srv/./a', '~/store', '/srv/a\nb', '']) {
    expect(serverFolderSchema.safeParse(wrong).success).toBe(false);
  }
});
