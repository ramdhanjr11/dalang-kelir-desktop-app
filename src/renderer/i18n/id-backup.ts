import type { Texts } from './en';

export const backup: Texts['backup'] = {
  open: 'Cadangan',
  view: 'Yang dilakukan',
  views: { export: 'Ekspor', import: 'Impor' },
  inside:
    'Salinan terenkripsi dari proyek Anda: nama, folder, aturan, izin, dan jadwal berulangnya.',
  never:
    'Tidak pernah ikut: Papan, obrolan, file proyek, server, kunci SSH, dan login Claude Anda. Siapkan lagi di tiap komputer.',
  keys: 'Akun dan kunci API-nya',
  leaveKeys: 'Jangan ikutkan',
  includeKeys: 'Ikutkan',
  keysWarning:
    'Siapa pun yang punya file ini dan kata sandinya bisa memakai akun-akun ini. Pilih kata sandi yang kuat. Kotak harus terbuka.',
  keyStates: { new: 'ditambah dengan kuncinya', needs_key: 'mendapat kuncinya' },
  hasKey: { add: 'sudah punya kunci di sini, tidak berubah', replace: 'kuncinya di sini diganti' },
  keysHelp:
    'Kotak harus terbuka. Akun baru belum boleh dipakai proyek mana pun sampai Anda mengizinkannya di Kotak.',
  passwordHelp:
    'Simpan di pengelola kata sandi. Tanpa itu, filenya tidak bisa dibuka siapa pun, termasuk Dalang Kelir.',
  save: 'Simpan cadangan terenkripsi',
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
