import type { Texts } from './en';

export const backup: Texts['backup'] = {
  open: 'Cadangan',
  view: 'Yang dilakukan',
  views: { export: 'Ekspor', import: 'Impor' },
  inside:
    'Salinan terenkripsi dari proyek Anda: nama, folder, aturan, izin, dan jadwal berulangnya.',
  never:
    'Tidak ikut: Papan, obrolan, file proyek, akun, kunci, dan login Claude Anda. Siapkan lagi login di tiap komputer.',
  password: 'Kata sandi',
  repeat: 'Ulangi kata sandi',
  passwordHelp:
    'Simpan di pengelola kata sandi. Tanpa itu, filenya tidak bisa dibuka siapa pun, termasuk Dalang Kelir.',
  tooShort: (length) => `Pakai minimal ${String(length)} karakter.`,
  different: 'Kedua kata sandi tidak sama.',
  missing: 'Isi kata sandi cadangannya.',
  save: 'Simpan cadangan terenkripsi',
  working: 'Sedang diproses…',
  saved: (file) => `Cadangan terenkripsi tersimpan sebagai ${file}.`,
  importHelp: 'Pilih file .dalang. Belum ada yang berubah sampai Anda konfirmasi.',
  choose: 'Pilih file',
  look: 'Lihat isinya',
  made: (computer, moment) => `Dibuat di ${computer}, ${moment}.`,
  mode: 'Cara impor',
  modes: { add: 'Tambah proyek baru', replace: 'Ganti pengaturan juga' },
  modeHelp: {
    add: 'Proyek yang sudah ada di sini tidak berubah.',
    replace: 'Pengaturan di sini diganti kalau berbeda. Proyek tidak pernah dihapus.',
  },
  isNew: 'Proyek baru',
  stays: 'Sudah ada, tidak berubah',
  same: 'Sudah ada, pengaturannya sama',
  replaced: 'Sudah ada, pengaturan ini berubah',
  noFolder: 'Foldernya tidak ada di komputer ini. Pilih folder, atau proyek ini tidak ikut.',
  chooseFolder: (name) => `Pilih folder untuk ${name}`,
  rules: 'Aturan',
  permission: (kind, from, to) => `${kind}: ${from} → ${to}`,
  schedules: (added, removed) =>
    `Jadwal berulang: ${String(added)} ditambah, ${String(removed)} dihapus`,
  nothing: 'Tidak ada yang akan berubah.',
  confirm: 'Impor',
  confirmReplace: 'Impor dan ganti',
  imported: 'Cadangan diimpor.',
};
