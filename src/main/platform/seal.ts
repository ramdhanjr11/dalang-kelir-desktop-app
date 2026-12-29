import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'node:crypto';
import { z } from 'zod';
import { Refusal } from '../refusal';

const CIPHER = 'aes-256-gcm';
/** Makes every guess of the password slow and heavy. Part of version 1 of every format. */
const COST = { N: 2 ** 17, r: 8, p: 1, maxmem: 2 ** 28 };

/** Encrypted text. Every part is base64. */
export const sealedSchema = z.object({ iv: z.base64(), tag: z.base64(), content: z.base64() });
export type Sealed = z.infer<typeof sealedSchema>;

export const createSalt = (): string => randomBytes(16).toString('base64');

export function deriveKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // The same letters can be typed as different characters on another computer.
    const text = password.normalize('NFKC');
    scrypt(text, Buffer.from(salt, 'base64'), 32, COST, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

/** The label is not secret. It ties the text to one place, so it cannot be moved to another. */
export function seal(text: string, key: Buffer, label = ''): Sealed {
  const iv = randomBytes(12);
  const cipher = createCipheriv(CIPHER, key, iv).setAAD(Buffer.from(label));
  const content = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return {
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    content: content.toString('base64'),
  };
}

export function unseal({ iv, tag, content }: Sealed, key: Buffer, label = ''): string {
  try {
    const options = { authTagLength: 16 };
    const decipher = createDecipheriv(CIPHER, key, Buffer.from(iv, 'base64'), options);
    decipher.setAAD(Buffer.from(label)).setAuthTag(Buffer.from(tag, 'base64'));
    const start = decipher.update(Buffer.from(content, 'base64'));
    return Buffer.concat([start, decipher.final()]).toString('utf8');
  } catch {
    // Something damaged looks the same as a wrong password.
    throw new Refusal('wrong_password');
  }
}
