import type { decision as english } from './en-decision';

export const decision: typeof english = {
  questions: {
    push: (agent) => `Izinkan ${agent} push hasil kerjanya?`,
    command: (agent) => `Izinkan ${agent} menjalankan perintah ini?`,
    delete: (agent) => `Izinkan ${agent} menghapus file ini?`,
    read_issues: (agent) => `Izinkan ${agent} membaca isu?`,
    create_issue: (agent) => `Izinkan ${agent} membuat isu ini?`,
    change_issue: (agent) => `Izinkan ${agent} mengubah isu ini?`,
    open_pull_request: (agent) => `Izinkan ${agent} membuka pull request ini?`,
    read_service: (agent) => `Izinkan ${agent} membaca dari layanan ini?`,
    change_service: (agent) => `Izinkan ${agent} mengirim ini ke layanannya?`,
    read_server: (agent) => `Izinkan ${agent} membaca dari server?`,
    run_on_server: (agent) => `Izinkan ${agent} menjalankan ini di server?`,
  },
  approvals: {
    push: 'Setujui push',
    command: 'Setujui perintah',
    delete: 'Setujui hapus',
    read_issues: 'Setujui membaca',
    create_issue: 'Setujui isu',
    change_issue: 'Setujui perubahan',
    open_pull_request: 'Setujui pull request',
    read_service: 'Setujui membaca',
    change_service: 'Setujui permintaan',
    read_server: 'Setujui membaca',
    run_on_server: 'Setujui perintah',
  },
  effects: {
    push: (target) => `Mengirim hasil kerja keluar dari komputer ini, ke ${target}.`,
    command: (target) =>
      `Berjalan sekali di ${target}. Perintah bisa menjangkau semua yang bisa Anda akses, juga di luar folder ini.`,
    delete: () => 'Menghapus file dari salinan tugas ini. Folder Anda sendiri tidak berubah.',
    read_issues: (target) => `Membaca dari ${target}. Tidak ada yang berubah di sana.`,
    create_issue: (target) => `Semua yang bisa melihat ${target} bisa membacanya.`,
    change_issue: (target) => `Semua yang bisa melihat ${target} bisa membaca komentarnya.`,
    open_pull_request: (target) =>
      `Meminta hasil kerja dimasukkan ke ${target}. Belum ada yang digabung.`,
    read_service: (target) => `Membaca dari ${target}. Seharusnya tidak ada yang berubah di sana.`,
    change_service: (target) =>
      `Dikirim ke ${target}. Ini bisa mengubah atau menghapus sesuatu di sana.`,
    read_server: (target) => `Membaca dari ${target}. Tidak ada yang berubah di sana.`,
    run_on_server: (target) =>
      `Mulai di ${target}. Perintah bisa menjangkau semua yang bisa dijangkau akunnya di server, juga di luar folder ini.`,
  },
};
