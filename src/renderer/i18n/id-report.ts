import type { Texts } from './en';

export const report: Texts['report'] = {
  open: 'Laporan',
  title: 'Laporan harian',
  help: 'Pekerjaan utama dari semua proyek, diambil dari data yang tersimpan. Tidak pernah dikirim sendiri.',
  statuses: { done: 'Selesai', running: 'Berjalan', needs_you: 'Perlu Anda', todo: 'Berikutnya' },
  steps: (done, total) => `${String(done)} dari ${String(total)} langkah`,
  finishedSteps: (steps) => `Sudah: ${steps}`,
  currentStep: (step) => `Sekarang: ${step}`,
  otherWork: 'Pekerjaan lain',
  empty: 'Tidak ada yang tersimpan pada hari ini.',
  previousDay: 'Hari sebelumnya',
  nextDay: 'Hari berikutnya',
  leaveOut: (text) => `Keluarkan ${text}`,
  restore: (count) => `Tampilkan lagi ${String(count)} baris yang dikeluarkan`,
  copy: 'Salin laporan',
  copied: 'Laporan sudah disalin. Tempelkan di mana saja.',
  add: 'Tambah',
  ownWork: 'Yang Anda kerjakan sendiri',
  project: 'Proyek',
};
