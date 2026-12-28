import type { Texts } from './en';

export const id: Texts = {
  language: 'Bahasa',
  sampleData: 'Data contoh',
  close: 'Tutup',
  tryAgain: 'Coba lagi',
  board: {
    statuses: {
      issue: 'Isu',
      todo: 'Todo',
      running: 'Berjalan',
      needs_you: 'Perlu Anda',
      done: 'Selesai',
    },
    priorities: {
      low: 'Prioritas rendah',
      medium: 'Prioritas sedang',
      high: 'Prioritas tinggi',
    },
    summary: (count) =>
      `${String(count.done)} selesai, ${String(count.left)} tersisa, ${
        count.waiting ? String(count.waiting) : 'tidak ada yang'
      } menunggu Anda`,
    needsDecision: 'Perlu keputusan Anda',
    askForChanges: 'Minta perbaikan',
    approved: (title) => `${title} disetujui dan selesai.`,
    reworking: (agent, title) => `${agent} memperbaiki ${title}.`,
    doneBy: (title, agent) => `${title}, dikerjakan ${agent}.`,
    runningCount: (count, limit) => `${String(count)} dari ${String(limit)}`,
    steps: (done, total) => `${String(done)} dari ${String(total)} langkah`,
    waitingFor: (title) => `Menunggu ${title}`,
    source: 'Sumber',
    allSources: 'Semua',
    local: 'Lokal',
    foundBy: (name) => `Lokal, ditemukan ${name}`,
    inRepository: (tag, repository) => `${tag} di ${repository}`,
    priority: 'Prioritas',
    assignedTo: 'Dikerjakan oleh',
    noAgent: 'Belum ada',
    noIssues: 'Belum ada isu. Masalah yang ditemukan Anda, Dalang, atau wayang muncul di sini.',
    noIssuesFromSource: 'Tidak ada isu dari sumber ini. Pilih Semua untuk melihat yang lain.',
    noTodos: 'Belum ada tugas. Isu pindah ke sini setelah Anda setujui.',
    noRunning: 'Tidak ada wayang berjalan. Mereka mulai dari tugas di Todo.',
    loading: 'Memuat Papan…',
    failed: 'Papan tidak bisa dimuat',
    failedHelp:
      'Tugas Anda tidak berubah. Coba lagi, atau buka ulang aplikasi kalau masih terjadi.',
  },
};
