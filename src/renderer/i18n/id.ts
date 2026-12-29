import type { Texts } from './en';
import { backup } from './id-backup';
import { claude } from './id-claude';
import { chat } from './id-chat';
import { computers } from './id-computers';
import { move } from './id-move';
import { decision } from './id-decision';
import { inbox } from './id-inbox';
import { password } from './id-password';
import { refusals } from './id-refusals';
import { report } from './id-report';
import { rules } from './id-rules';
import { schedule } from './id-schedule';
import { search } from './id-search';
import { usage } from './id-usage';
import { vault } from './id-vault';
import { work } from './id-work';
import { workspace } from './id-workspace';

export const id: Texts = {
  language: 'Bahasa',
  close: 'Tutup',
  cancel: 'Batal',
  refusals,
  tryAgain: 'Coba lagi',
  loading: 'Memuat…',
  loadFailed: 'Data Anda tidak bisa dimuat',
  loadFailedHelp:
    'Tidak ada yang berubah. Coba lagi, atau buka ulang aplikasi kalau masih terjadi.',
  broken: {
    title: 'Bagian ini tidak bisa ditampilkan',
    help: 'Tidak ada yang hilang, dan wayang tetap bekerja. Kalau terjadi lagi, buka ulang Dalang Kelir.',
    recovered: 'Jendelanya sempat berhenti lalu dibuka lagi. Wayang tetap bekerja.',
  },
  note: {
    open: 'Buka tugas',
    close: 'Tutup catatan ini',
    needsYou: (agent, title) => `${agent} butuh Anda: ${title}`,
  },
  dialog: {
    lose: 'Buang yang sudah Anda ketik?',
    keep: 'Lanjut menulis',
    discard: 'Buang',
  },
  closing: {
    title: 'Wayang masih bekerja',
    help: 'Wayang bisa lanjut di latar belakang. Aplikasinya lalu ada di area ikon, di sebelah jam. Kalau dihentikan, tugasnya kembali ke Todo dan file-nya tetap ada.',
    keep: 'Lanjut bekerja',
    stop: 'Hentikan dan tutup',
  },
  project: {
    add: 'Tambah Dalang',
    help: 'Tiap Dalang menjalankan satu proyek, dengan obrolan, papan, dan izinnya sendiri.',
    name: 'Nama proyek',
    nameMissing: 'Isi nama proyeknya dulu.',
    folder: 'Folder kerja',
    noFolder: 'Belum ada folder yang dipilih',
    chooseFolder: 'Pilih folder',
    folderMissing: 'Pilih folder tempat Dalang bekerja.',
    create: 'Buat Dalang',
    noRepository:
      'Folder ini belum punya repositori Git dengan commit. Wayang membutuhkannya, karena tiap wayang bekerja di salinannya sendiri.',
    repositoryHelp:
      'Versi pertama berisi semua file, kecuali file rahasia dan node_modules. Tidak ada yang keluar dari komputer ini.',
    createRepository: 'Buat dan lanjutkan',
    noRepositoryNow: 'Lanjut tanpa itu',
    all: (count) => `Semua ${String(count)}`,
    list: 'Proyek',
    search: 'Cari proyek',
    noMatch: 'Tidak ada proyek dengan nama itu.',
    groups: { needsYou: 'Perlu Anda', working: 'Sedang berjalan', quiet: 'Sedang tenang' },
    waiting: (count) => `${String(count)} menunggu Anda`,
    running: (count) => `${String(count)} wayang berjalan`,
    left: (count) => `${String(count)} tersisa`,
    nothing: 'Tidak ada tugas',
    pin: (name) => `Sematkan ${name}`,
    unpin: (name) => `Lepas sematan ${name}`,
  },
  chat,
  work,
  workspace,
  inbox,
  usage,
  password,
  vault,
  computers,
  move,
  search,
  report,
  rules,
  schedule,
  backup,
  claude,
  permissions: {
    title: 'Izin',
    help: 'Apa yang boleh dilakukan wayang di proyek ini. Setiap permintaan dicatat.',
    kinds: { push: 'Push hasil kerja', command: 'Jalankan perintah', delete: 'Hapus file' },
    levels: {
      deny: 'Jangan pernah',
      ask: 'Tanya saya setiap kali',
      auto: 'Selalu, tanpa bertanya',
    },
    neverAutomatic: 'Perintah dan penghapusan selalu butuh jawaban Anda.',
  },
  board: {
    name: 'Papan',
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
    waitingForDecision: 'Menunggu keputusan Anda',
    ...decision,
    requestOf: (title, reason) => `Untuk ${title}: ${reason}`,
    deny: 'Tolak',
    denyTitle: 'Tolak permintaan ini?',
    denyHelp: 'Wayang melanjutkan tanpa itu. Anda bisa memberi tahu apa yang harus dilakukan.',
    denyMessage: 'Sebaiknya bagaimana? (opsional)',
    allowed: (agent) => `Disetujui. ${agent} melanjutkan.`,
    denied: (agent) => `Ditolak. ${agent} melanjutkan tanpa itu.`,
    runningCount: (count, limit) => `${String(count)} dari ${String(limit)}`,
    steps: (done, total) => `${String(done)} dari ${String(total)} langkah`,
    waitingFor: (title) => `Menunggu ${title}`,
    source: 'Sumber',
    allSources: 'Semua',
    local: 'Lokal',
    addedByYou: 'Lokal, ditambahkan Anda',
    foundBy: (name) => `Lokal, ditemukan ${name}`,
    inRepository: (tag, repository) => `${tag} di ${repository}`,
    priority: 'Prioritas',
    assignedTo: 'Dikerjakan oleh',
    noAgent: 'Belum ada',
    noIssues: 'Belum ada isu. Masalah yang ditemukan Anda, Dalang, atau wayang muncul di sini.',
    noIssuesFromSource: 'Tidak ada isu dari sumber ini. Pilih Semua untuk melihat yang lain.',
    noTodos: 'Belum ada tugas. Isu pindah ke sini setelah Anda setujui.',
    noRunning: 'Tidak ada wayang berjalan. Mereka mulai dari tugas di Todo.',
    getIssues: 'Ambil isu',
    gettingIssues: 'Mengambil isu…',
    gotIssues: (count) =>
      count === 0 ? 'Tidak ada isu baru.' : `${String(count)} isu baru di Papan.`,
    openIssue: (host) => `Buka di ${host}`,
    addTask: 'Tambah tugas',
    taskTitle: 'Judul',
    taskTitleMissing: 'Isi judul tugasnya dulu.',
    description: 'Keterangan (opsional)',
    kind: 'Kolom',
    moveToTodo: 'Jadikan todo',
    movedToTodo: (title) => `${title} masuk Todo.`,
    added: (title) => `${title} ditambahkan ke Papan.`,
    moveUp: 'Naikkan',
    moveDown: 'Turunkan',
    failures: {
      signed_out: 'Claude belum login di komputer ini. Login di sini, lalu coba lagi.',
      usage_limit: 'Batas pemakaian akun Claude ini habis. Coba lagi setelah batasnya diperbarui.',
      over_budget:
        'Wayang mencapai batas biayanya. Kalau dilanjutkan, ia boleh memakai sebanyak itu lagi.',
      overloaded: 'Claude sedang terlalu sibuk. Coba lagi beberapa menit lagi.',
      model_missing: 'Akun ini tidak bisa memakai model yang dipilih.',
      history_missing: 'Percakapan sebelumnya sudah hilang. Yang baru mulai dari file tersimpan.',
      stopped_unexpectedly: 'Wayang berhenti tiba-tiba. File-filenya tetap ada.',
    },
    stops: {
      finished: 'Selesai',
      paused: 'Dijeda. Kemajuannya tersimpan.',
      interrupted: 'Aplikasi tertutup saat ini berjalan. Kemajuannya tersimpan.',
      asked: 'Menunggu jawaban Anda',
      failed: 'Berhenti karena masalah',
    },
    start: 'Mulai',
    goOn: 'Lanjutkan',
    tryAgain: 'Coba lagi',
    pause: 'Jeda',
    stopAll: 'Hentikan semua wayang',
    stoppedAll: 'Semua wayang dijeda. Kemajuannya tersimpan.',
    started: (title) => `${title} dimulai.`,
    paused: (title) => `${title} dijeda.`,
    answer: 'Jawaban Anda',
    chooseAnswer: 'Pilih jawaban',
    ownAnswer: 'Atau dengan kata-kata Anda',
    suggested: 'Disarankan',
    answerMissing: 'Tulis jawabannya dulu.',
    sendAnswer: 'Kirim jawaban',
  },
};
