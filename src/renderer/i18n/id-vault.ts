import type { Texts } from './en';

export const vault: Texts['vault'] = {
  open: 'Kotak',
  title: 'Kotak',
  help: 'Kunci akun Anda, terenkripsi di komputer ini. Wayang tidak pernah melihatnya.',
  empty: 'Pilih kata sandi utama',
  emptyHelp:
    'Kata sandi ini mengunci semua kunci, jadi program yang menyalin filenya tidak bisa membacanya. Anda mengetiknya sekali tiap kali aplikasi dibuka.',
  emptyWarning:
    'Simpan di pengelola kata sandi. Kata sandi ini tidak pernah disimpan di sini, jadi tidak bisa dipulihkan.',
  create: 'Buat Kotak',
  created: 'Kotak siap dan terbuka.',
  locked: 'Kotak terkunci',
  lockedHelp: 'Pekerjaan yang memakai akun menunggu sampai Anda membukanya.',
  unlock: 'Buka kunci',
  unlocked: 'Kotak terbuka.',
  isOpen: 'Kotak terbuka',
  openHelp: 'Kotak terkunci sendiri saat aplikasi ditutup.',
  lock: 'Kunci sekarang',
  nowLocked: 'Kotak terkunci.',
  forgot: 'Lupa kata sandi?',
  unreadable: 'Kunci yang disimpan tidak bisa dibuka',
  unreadableHelp:
    'Filenya rusak, atau milik pengguna lain di komputer ini. Tidak ada yang diubah. Kalau terus begini, mulai dari awal.',
  startOver: 'Mulai dari awal',
  startOverTitle: 'Hapus semua kunci?',
  startOverHelp:
    'Semua kunci di Kotak dihapus, dan akun perlu Anda sambungkan lagi. Ini tidak bisa dibatalkan. Proyek, obrolan, dan login Claude Anda tetap ada.',
  confirmStartOver: 'Hapus semua kunci',
  startedOver: 'Semua kunci sudah dihapus.',
};
