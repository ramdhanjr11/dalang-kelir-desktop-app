import { createHash } from 'node:crypto';
import type { CloudFiles } from './drive.adapter';

const PLACE = /^(?:log|keys)\.([\w-]+)\./;

/** Tells in a file name which key opens it. The key cannot be found from this. */
export const createKeyId = (key: Buffer): string =>
  createHash('sha256').update('dalang-kelir').update(key).digest('hex').slice(0, 12);

/** Removes what only another key opens. */
export async function removeOtherKeys(files: CloudFiles, key: Buffer): Promise<void> {
  const own = createKeyId(key);
  for (const { id, name } of await files.list()) {
    const keyId = PLACE.exec(name)?.[1];
    if (keyId && keyId !== own) await files.remove(id);
  }
}
