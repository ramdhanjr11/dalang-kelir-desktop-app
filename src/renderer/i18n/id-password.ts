import type { Texts } from './en';

export const password: Texts['password'] = {
  name: 'Kata sandi',
  repeat: 'Ulangi kata sandi',
  tooShort: (length) => `Pakai minimal ${String(length)} karakter.`,
  different: 'Kedua kata sandi tidak sama.',
  missing: 'Isi kata sandinya dulu.',
  working: 'Sedang diproses…',
  show: 'Tampilkan yang diketik',
  hide: 'Sembunyikan yang diketik',
};
