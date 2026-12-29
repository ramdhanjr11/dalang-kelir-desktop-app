import { createHash } from 'node:crypto';

/** The same text that `ssh` and hosting providers show. */
export function readFingerprint(hostKey: string): string {
  const content = Buffer.from(hostKey.split(' ')[1] ?? '', 'base64');
  const hash = createHash('sha256').update(content).digest('base64');
  return `SHA256:${hash.replace(/=+$/, '')}`;
}
