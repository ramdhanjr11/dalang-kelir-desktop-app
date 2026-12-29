import { z } from 'zod';
import { Refusal } from '../refusal';
import { createSalt, deriveKey, seal, sealedSchema, unseal } from './seal';

const FORMAT = 'dalang-kelir-encrypted';

const fileSchema = sealedSchema.extend({
  format: z.literal(FORMAT),
  version: z.literal(1),
  salt: z.base64(),
});

/** Turns text into a file that can only be read, or changed, with the password. */
export async function encryptText(text: string, password: string): Promise<string> {
  const salt = createSalt();
  const sealed = seal(text, await deriveKey(password, salt));
  return JSON.stringify({ format: FORMAT, version: 1, salt, ...sealed });
}

function readFile(file: string) {
  try {
    return fileSchema.parse(JSON.parse(file));
  } catch {
    throw new Refusal('not_a_backup');
  }
}

export async function decryptText(file: string, password: string): Promise<string> {
  const { salt, ...sealed } = readFile(file);
  return unseal(sealed, await deriveKey(password, salt));
}
