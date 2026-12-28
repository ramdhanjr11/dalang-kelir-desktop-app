import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'node:crypto';
import { z } from 'zod';
import { Refusal } from '../refusal';

const FORMAT = 'dalang-kelir-encrypted';
const CIPHER = 'aes-256-gcm';
/** Makes every guess of the password slow and heavy. Part of version 1 of the format. */
const COST = { N: 2 ** 17, r: 8, p: 1, maxmem: 2 ** 28 };

const fileSchema = z.object({
  format: z.literal(FORMAT),
  version: z.literal(1),
  salt: z.base64(),
  iv: z.base64(),
  tag: z.base64(),
  content: z.base64(),
});

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // The same letters can be typed as different characters on another computer.
    scrypt(password.normalize('NFKC'), salt, 32, COST, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

/** Turns text into a file that can only be read, or changed, with the password. */
export async function encryptText(text: string, password: string): Promise<string> {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv(CIPHER, await deriveKey(password, salt), iv);
  const content = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const parts = { salt, iv, tag: cipher.getAuthTag(), content };
  const encoded = Object.entries(parts).map(([name, part]) => [name, part.toString('base64')]);
  return JSON.stringify({ format: FORMAT, version: 1, ...Object.fromEntries(encoded) });
}

function readParts(file: string) {
  try {
    const { salt, iv, tag, content } = fileSchema.parse(JSON.parse(file));
    const decode = (part: string) => Buffer.from(part, 'base64');
    return { salt: decode(salt), iv: decode(iv), tag: decode(tag), content: decode(content) };
  } catch {
    throw new Refusal('not_a_backup');
  }
}

export async function decryptText(file: string, password: string): Promise<string> {
  const { salt, iv, tag, content } = readParts(file);
  const key = await deriveKey(password, salt);
  try {
    const decipher = createDecipheriv(CIPHER, key, iv, { authTagLength: 16 });
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(content), decipher.final()]).toString('utf8');
  } catch {
    // A damaged file looks the same as a wrong password.
    throw new Refusal('wrong_password');
  }
}
