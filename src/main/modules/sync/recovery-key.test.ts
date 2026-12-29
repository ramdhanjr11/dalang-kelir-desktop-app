import { randomBytes } from 'node:crypto';
import { expect, it } from 'vitest';
import { readRecoveryKey, writeRecoveryKey } from './recovery-key';

const recovery = { key: randomBytes(32), secret: 'pretend-secret' };

it('reads back what it wrote, also when it was broken into lines', () => {
  const text = writeRecoveryKey(recovery);
  expect(readRecoveryKey(text)).toEqual(recovery);
  expect(readRecoveryKey(` ${text.slice(0, 20)}\r\n${text.slice(20)} \n`)).toEqual(recovery);
});

it('refuses a key that is not complete, changed or something else', () => {
  const text = writeRecoveryKey(recovery);
  const changed = text.replace(/^DK1\../, (start) => (start.endsWith('A') ? 'DK1.B' : 'DK1.A'));
  const short = writeRecoveryKey({ ...recovery, key: randomBytes(16) });
  for (const wrong of ['', 'a password', text.slice(0, -1), changed, short]) {
    expect(() => readRecoveryKey(wrong)).toThrow('bad_recovery_key');
  }
});
