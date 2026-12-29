import { expect, it } from 'vitest';
import { decryptText, encryptText } from './encrypt-text';

const PASSWORD = 'a pretend password';

it('gives the text back only with the same password', async () => {
  const file = await encryptText('Toko “online”', PASSWORD);
  expect(file).not.toContain('Toko');
  expect(await decryptText(file, PASSWORD)).toBe('Toko “online”');
  await expect(decryptText(file, 'another password')).rejects.toThrow('wrong_password');
});

it('never makes the same file twice', async () => {
  expect(await encryptText('same', PASSWORD)).not.toBe(await encryptText('same', PASSWORD));
});

it('refuses a file that was changed or that is something else', async () => {
  const file = JSON.parse(await encryptText('text', PASSWORD)) as Record<string, string>;
  const changed = JSON.stringify({ ...file, content: Buffer.from('tex!').toString('base64') });
  await expect(decryptText(changed, PASSWORD)).rejects.toThrow('wrong_password');
  await expect(decryptText('hello', PASSWORD)).rejects.toThrow('not_a_backup');
  await expect(decryptText('{"version":1}', PASSWORD)).rejects.toThrow('not_a_backup');
});
