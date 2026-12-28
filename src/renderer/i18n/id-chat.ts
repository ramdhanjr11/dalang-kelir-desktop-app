import type { Texts } from './en';

export const chat: Texts['chat'] = {
  name: 'Obrolan',
  view: 'Tampilan',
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
    'Masuk dulu ke akun Claude yang lain di Claude Code resmi. Setelah itu lanjutkan di sini. Dalang mendapat sesi baru dengan ringkasan obrolan ini.',
  accountGo: 'Lanjutkan obrolan ini',
  context: (percent) => `Konteks terpakai ${String(percent)}%`,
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
