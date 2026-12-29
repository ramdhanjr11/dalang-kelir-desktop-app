import type { Texts } from './en';

export const addition: Texts['addition'] = {
  add: 'Tambahkan ke proyek',
  adding: 'Menambahkan…',
  help: (target) =>
    `Pekerjaan ini selesai, tetapi belum masuk ke proyek Anda. Lihat perubahannya, lalu tambahkan ke ${target}. Tidak ada yang di-push.`,
  done: (target) => `Pekerjaannya sekarang ada di proyek Anda, di ${target}.`,
  doneWithCopy: (target) =>
    `Pekerjaannya sekarang ada di proyek Anda, di ${target}. Salinan terpisahnya dibiarkan, karena sedang dipakai atau punya file yang tidak tersimpan di tempat lain.`,
  added: 'Pekerjaan ini sudah ada di proyek Anda.',
  inProject: 'Sudah di proyek',
  noBranch:
    'Folder proyek Anda tidak sedang di sebuah branch, jadi hasil kerjanya bisa hilang di sana. Pindah dulu ke sebuah branch, misalnya main.',
  conflict: 'Ini tidak bisa ditambahkan otomatis',
  conflictHelp: (target) =>
    `${target} sudah berubah di tempat yang sama sejak tugas ini dimulai. Tidak ada yang diubah, dan hasil kerjanya tetap tersimpan. Ini tentang:`,
  conflictNext:
    'Minta Dalang membuat tugas baru untuk mengulang perubahan ini, atau gabungkan sendiri dengan perintah ini di folder proyek:',
};
