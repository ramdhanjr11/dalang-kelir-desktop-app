import type { Texts } from './en';

export const broken: Texts['broken'] = {
  title: 'Bagian ini tidak bisa ditampilkan',
  help: 'Tidak ada yang hilang, dan wayang tetap bekerja. Kalau terjadi lagi, buka ulang Dalang Kelir.',
  unreadable: (count) =>
    `${String(count)} catatan tersimpan tidak bisa dibaca, jadi dilewati. Tidak ada yang dihapus. Periksa lagi izin dan aturan proyek Anda.`,
  recovered: 'Jendelanya sempat berhenti lalu dibuka lagi. Wayang tetap bekerja.',
};
