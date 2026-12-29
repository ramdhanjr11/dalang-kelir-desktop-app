import type { Texts } from './en';

export const chat: Texts['chat'] = {
  name: 'Obrolan',
  view: 'Tampilan',
  older: 'Tampilkan pesan sebelumnya',
  empty:
    'Ceritakan ke Dalang apa yang ingin Anda selesaikan. Pesan Anda dijadikan kartu, lalu dikerjakan wayang.',
  you: 'Anda',
  dalang: 'Dalang',
  thinking: 'Dalang sedang berpikir…',
  message: 'Pesan untuk Dalang',
  placeholder: 'Misalnya: checkout error di HP, tambah filter harga',
  keys: 'Enter mengirim. Shift+Enter membuat baris baru.',
  missing: 'Tulis pesannya dulu.',
  send: 'Kirim',
  stop: 'Stop',
  stopped: 'Anda menghentikan jawaban ini.',
  account: 'Ganti akun',
  accountTitle: 'Lanjut dengan akun lain',
  accountHelp:
    'Login dulu ke akun Claude yang lain. Setelah itu lanjutkan di sini. Dalang mendapat sesi baru dengan ringkasan obrolan ini.',
  accountGo: 'Lanjutkan obrolan ini',
  context: (percent) => `Konteks terpakai ${String(percent)}%`,
  files: {
    attach: 'Lampirkan file',
    list: 'File terlampir',
    remove: (name) => `Hapus ${name}`,
    tooMany: (limit) => `Satu pesan paling banyak berisi ${String(limit)} file.`,
    problems: {
      secret: (name) => `${name} bisa berisi kunci atau kata sandi, jadi tidak bisa dikirim.`,
      imageTooLarge: (name) => `${name} terlalu besar. Batas gambar adalah 3,5 MB.`,
      textTooLarge: (name) => `${name} terlalu besar. Batas file teks adalah 200 KB.`,
      otherKind: (name) =>
        `${name} tidak bisa dibaca. Yang bisa hanya gambar PNG, JPEG, GIF, WebP, dan file teks.`,
    },
  },
  suggestions: ['Ringkas hari ini', 'Apa berikutnya?'],
  copy: 'Salin jawaban',
  copied: 'Tersalin',
  steps: (count) => `${String(count)} langkah`,
  tools: {
    read_board: 'Membaca Papan',
    add_task: 'Menambah kartu',
    approve_issue: 'Menyetujui isu',
    start_task: 'Memulai wayang',
    pause_task: 'Menjeda wayang',
    Read: 'Membaca file',
    Glob: 'Mencari file',
    Grep: 'Mencari di proyek',
  },
};
