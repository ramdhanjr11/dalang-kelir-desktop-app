import { createHash } from 'node:crypto';
import { Refusal } from '../../refusal';

const START = 'DK1';

/** What a new computer needs: the key of the data, and the code that Google asks the app for. */
export interface Recovery {
  key: Buffer;
  secret: string;
}

const createCheck = (text: string) =>
  createHash('sha256').update(text).digest('base64url').slice(0, 8);

export function writeRecoveryKey({ key, secret }: Recovery): string {
  const parts = [START, key.toString('base64url'), Buffer.from(secret).toString('base64url')];
  const text = parts.join('.');
  return `${text}.${createCheck(text)}`;
}

/** The check finds a key that was not copied completely. */
export function readRecoveryKey(text: string): Recovery {
  // A password manager or a mail may break it into lines.
  const [start, key = '', secret = '', check] = text.replaceAll(/\s/g, '').split('.');
  const bytes = Buffer.from(key, 'base64url');
  const isComplete = check === createCheck([start, key, secret].join('.'));
  if (start !== START || !isComplete || bytes.length !== 32) throw new Refusal('bad_recovery_key');
  return { key: bytes, secret: Buffer.from(secret, 'base64url').toString() };
}
