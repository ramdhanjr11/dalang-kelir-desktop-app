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
    'Semua kunci di Kotak dihapus, dan tiap akun perlu Anda beri kunci lagi. Kalau komputer Anda tersambung, Anda juga perlu kunci pemulihannya. Ini tidak bisa dibatalkan. Proyek, obrolan, izin, dan login Claude Anda tetap ada.',
  confirmStartOver: 'Hapus semua kunci',
  startedOver: 'Semua kunci sudah dihapus.',
  accounts: 'Akun tersambung',
  noAccounts: 'Belum ada akun. Sambungkan satu, lalu pilih proyek yang boleh memakainya.',
  connect: 'Sambungkan akun',
  usedBy: (projects) =>
    projects.length > 0
      ? `Dipakai di ${projects.join(', ')}`
      : 'Belum boleh dipakai di proyek mana pun',
  name: 'Nama di Dalang Kelir',
  nameMissing: 'Beri nama akunnya dulu.',
  token: 'Token',
  tokenMissing: 'Tempel tokennya dulu.',
  service: 'Layanan',
  services: { github: 'GitHub', gitlab: 'GitLab', ssh: 'SSH', other: 'Lainnya' },
  address: 'Alamat',
  addressWrong: 'Tulis alamat lengkap layanannya, diawali https://.',
  scheme: 'Cara masuk',
  schemes: { bearer: 'Token', basic: 'ID dan rahasia' },
  tokenHelps: {
    github:
      'Buat fine-grained token hanya untuk repositori yang diperlukan, dengan Issues dan Pull requests diatur ke “Read and write”.',
    gitlab:
      'Buat token dengan cakupan “api”. GitLab memerlukannya untuk membuat isu dan merge request.',
    other:
      'Tempelkan token seperti yang diberikan layanannya. Untuk ID dan rahasia, tulis dengan titik dua di antaranya: id:rahasia. Ini baru diperiksa saat agen memakainya.',
  },
  host: 'Server',
  port: 'Port',
  user: 'Nama pengguna',
  serverWrong: 'Isi alamat server, misalnya server.example.com, port, dan nama penggunanya.',
  usualKeys: 'Memakai kunci SSH yang sudah berfungsi di komputer ini.',
  chooseKeyFile: 'Pilih file kunci',
  useUsualKeys: 'Pakai kunci biasa',
  serverHelp:
    'Pakai akun server dengan hak terbatas, jangan root. Perintah bisa melakukan semua yang bisa dilakukan akun itu. Kunci SSH Anda tetap di tempatnya. Kunci dengan kata sandi hanya bisa dipakai lewat agen SSH komputer ini.',
  checkServer: 'Periksa server',
  fingerprintOf: (host) => `${host} menunjukkan sidik jari ini:`,
  fingerprintHelp:
    'Bandingkan dengan yang ada di server atau penyedia hosting Anda. Kalau berbeda, tutup jendela ini.',
  fingerprintMatches: 'Cocok, sambungkan',
  back: 'Kembali',
  replaceServerHelp: 'Periksa servernya lagi di komputer ini. Izinnya tidak berubah.',
  serverFolder: 'Folder yang diizinkan di server',
  serverFolderWrong: 'Tulis alamat lengkapnya, misalnya /srv/toko. Tidak bisa seluruh server.',
  makeToken: 'Buat token',
  connecting: 'Menyambungkan…',
  connectConfirm: 'Sambungkan',
  connected: (name) => `${name} tersambung. Belum boleh dipakai di proyek mana pun.`,
  replace: 'Ganti kunci',
  replaceOf: (name) => `Ganti kunci ${name}`,
  replaceHelp: 'Pakai token baru dari akun yang sama. Izinnya tidak berubah.',
  replaced: (name) => `Kunci ${name} sudah diganti.`,
  noKey: 'Kuncinya belum ada di komputer ini.',
  addKey: 'Tambah kunci',
  addKeyOf: (name) => `Tambah kunci ${name}`,
  disconnect: 'Putuskan',
  disconnectOf: (name) => `Putuskan ${name}`,
  disconnectTitle: (name) => `Putuskan ${name}?`,
  loses: (projects) =>
    projects.length > 0
      ? `Wayang di ${projects.join(', ')} tidak bisa lagi memakai akun ini.`
      : 'Tidak ada proyek yang memakai akun ini.',
  disconnectHelp:
    'Kuncinya dihapus dari semua komputer yang tersambung. Tokennya masih ada di layanannya sampai Anda menghapusnya di sana.',
  disconnected: (name) => `${name} sudah diputuskan.`,
  access: 'Izin',
  project: 'Proyek',
  blocked: 'Tidak boleh dipakai di proyek ini',
  only: (repository) => `Hanya repositori ${repository}`,
  onlyAt: (address) => `Hanya permintaan ke ${address}`,
  onlyIn: (folder) => `Hanya membaca di folder ${folder}`,
  allow: 'Izinkan di sini',
  allowOf: (name) => `Izinkan ${name} di proyek ini`,
  remove: 'Cabut izin',
  removeOf: (name) => `Cabut izin ${name}`,
  actions: {
    read_issues: 'Baca isu',
    create_issue: 'Buat isu',
    change_issue: 'Komentari dan tutup isu',
    open_pull_request: 'Buka pull request',
    read_service: 'Baca data',
    change_service: 'Kirim perubahan',
    read_server: 'Baca file dan log',
    run_on_server: 'Jalankan perintah',
  },
  levels: { deny: 'Tolak', ask: 'Tanya', auto: 'Otomatis' },
  pushHelp:
    'Push memakai login Git di komputer ini. Aturannya ada di Izin pada Papan. Wayang tidak bisa menggabungkan pull request.',
};
