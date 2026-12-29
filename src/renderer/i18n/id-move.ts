import type { Texts } from './en';

export const move: Texts['move'] = {
  where: 'Tempat proyek berjalan',
  nowhere: 'Siap dipindah',
  release: 'Siapkan pindah',
  releaseOf: (name) => `Siapkan ${name} untuk pindah`,
  releaseTitle: (name) => `Siapkan ${name} untuk pindah?`,
  releaseHelp:
    'Wayang dan Dalang berhenti di sini, dan pekerjaannya di-push. Setelah itu pilih “Lanjutkan di sini” di komputer lain.',
  unsent: (count) =>
    count === 0
      ? 'Semua pekerjaan wayang sudah di-push.'
      : `Pekerjaan ${String(count)} tugas akan di-push, masing-masing ke cabangnya sendiri.`,
  ownWork: (folder) =>
    `Ada perubahan Anda sendiri di ${folder} yang belum di-push. Perubahan itu tetap di komputer ini.`,
  releasing: 'Mengirim pekerjaan…',
  released: (name) => `${name} siap. Pilih “Lanjutkan di sini” di komputer lain.`,
  take: 'Lanjutkan di sini',
  takeOf: (name) => `Lanjutkan ${name} di sini`,
  takeTitle: (name) => `Lanjutkan ${name} di sini?`,
  takeHelp:
    'Semuanya sudah siap. Pilih folder proyek ini di komputer ini. Kalau belum ada, clone repositorinya dulu.',
  notReleased: (computer) =>
    `${computer} belum menyiapkan pemindahan. Kode yang belum di-push tetap di sana. Lanjutkan hanya kalau komputer itu sedang tidak bisa dipakai.`,
  noClaude: 'Claude Code belum login di komputer ini. Login dulu, kalau tidak wayang akan gagal.',
  noKeys: (names) =>
    `Kuncinya belum ada di komputer ini untuk: ${names.join(', ')}. Tambahkan di Kotak, kalau tidak wayang akan menunggu.`,
  taking: 'Mengambil pekerjaan…',
  taken: (name) => `${name} sekarang berjalan di komputer ini.`,
};
