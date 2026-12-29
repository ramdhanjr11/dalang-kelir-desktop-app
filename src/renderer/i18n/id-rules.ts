import type { Texts } from './en';

export const rules: Texts['rules'] = {
  title: 'Aturan',
  help: 'Cara Dalang menjalankan proyek ini. Proyek lain punya aturannya sendiri.',
  agents: 'Wayang dan model',
  dalang: 'Dalang',
  dalangRole: 'Membagi pekerjaan dan bicara dengan Anda',
  newSession: 'Mulai sesi baru',
  newSessionReady:
    'Pesan Anda berikutnya memulai sesi baru. Dalang tetap mendapat percakapan sejauh ini.',
  newSessionHelp: 'Untuk akun Claude lain, login dulu ke akun itu. Setelah itu mulai sesi baru.',
  modelOf: (name) => `Model ${name}`,
  roleOf: (name) => `Yang dikerjakan ${name}`,
  roleExample: 'Misalnya: halaman dan desain',
  limitOf: (name) => `Batas ${name}`,
  remove: (name) => `Hapus ${name}`,
  add: 'Tambah wayang',
  limits: 'Batas',
  atOnce: 'Wayang yang bekerja bersamaan',
  daily: 'Batas harian',
  noLimit: 'Tanpa batas',
  spentToday: (spent) => `${spent} terpakai hari ini.`,
  limitHelp:
    'Saat batas tercapai, pekerjaan berhenti dan bertanya kepada Anda. Wayang yang bekerja bersamaan bisa sedikit melewati batas harian. Angkanya perkiraan dari Claude Code. Dengan paket Claude, ini bukan tagihan tambahan.',
  alone: 'Yang boleh dilakukan Dalang sendiri',
  decisions: {
    startTasks: 'Memulai tugas dari Todo',
    approveIssues: 'Mengubah isu jadi todo',
    retryFailed: 'Mengulang pekerjaan yang gagal',
  },
  ask: 'Tanya saya',
  goAhead: 'Langsung saja',
};
