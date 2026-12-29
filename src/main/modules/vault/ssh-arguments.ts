import type { Server, ServerKey } from '../../../shared/server';

/** `ssh` replaces things like `%h` in a path. */
const writePath = (path: string) => path.replaceAll('\\', '/').replaceAll('%', '%%');

export const writeKnownHost = ({ host, port }: Server, hostKey: string): string =>
  `${port === 22 ? host : `[${host}]:${String(port)}`} ${hostKey}\n`;

/**
 * The settings of the user's own `ssh` are left out, so a connection does nothing else than what
 * the user saw.
 */
function writeArguments(
  { host, port, user }: Server,
  { knownHosts, command }: { knownHosts: string; command: string },
  more: string[],
): string[] {
  const options = [
    'BatchMode=yes',
    `UserKnownHostsFile="${writePath(knownHosts)}"`,
    'GlobalKnownHostsFile=none',
    'UpdateHostKeys=no',
    'VerifyHostKeyDNS=no',
    'ForwardAgent=no',
    'ClearAllForwardings=yes',
    'ConnectTimeout=15',
    'ServerAliveInterval=15',
    ...more,
  ].flatMap((option) => ['-o', option]);
  return ['-F', 'none', '-T', '-p', String(port), '-l', user, ...options, '--', host, command];
}

/** Writes down which key the server shows. It offers no way to sign in, so no key is used. */
export const writeLookArguments = (server: Server, knownHosts: string): string[] =>
  writeArguments(server, { knownHosts, command: 'exit 0' }, [
    'StrictHostKeyChecking=accept-new',
    'PreferredAuthentications=none',
  ]);

/** Accepts only the server with the confirmed key. */
export const writeSshArguments = (
  server: Server,
  { keyFile }: ServerKey,
  place: { knownHosts: string; command: string },
): string[] =>
  writeArguments(server, place, [
    'StrictHostKeyChecking=yes',
    ...(keyFile ? ['IdentitiesOnly=yes', `IdentityFile="${writePath(keyFile)}"`] : []),
  ]);
