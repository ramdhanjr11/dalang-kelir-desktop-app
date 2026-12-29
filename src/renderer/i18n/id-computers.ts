import type { Texts } from './en';

export const computers: Texts['computers'] = {
  open: 'Komputer',
  title: 'Komputer',
  help: 'Proyek, obrolan, dan Papan yang sama di semua komputer, lewat Google Drive Anda sendiri. Semuanya dienkripsi sebelum keluar dari komputer ini.',
  synced: (time) => `Semuanya sudah sama. Terakhir disinkronkan pukul ${time}.`,
  syncNow: 'Sinkronkan sekarang',
  runsOn: (name) =>
    `Wayang di proyek ini berjalan di ${name}. Di sini Anda bisa mengikutinya, serta menambah atau mengurutkan tugas. Bicara dengan Dalang di komputer itu.`,
  runsNowhere:
    'Proyek ini siap dipindah, jadi wayangnya sedang tidak berjalan di mana pun. Pilih tempat melanjutkannya.',
  outdated: 'Komputer lain memakai Dalang Kelir yang lebih baru',
  outdatedHelp:
    'Sebagian perubahannya belum bisa dibaca di sini. Pasang versi yang sama di komputer ini. Perubahan Anda sendiri tetap dibagikan.',
  conflicts: 'Diubah di dua komputer',
  conflictsHelp: 'Yang dipakai adalah perubahan yang lebih akhir. Periksa apakah itu yang benar.',
  about: {
    priority: (project, task) => `${project}: prioritas ${task}`,
    rules: (project) => `${project}: aturan`,
    permissions: (project) => `${project}: izin`,
  },
  usedFrom: (name) => `Dipakai: perubahan dari ${name}`,
  understood: 'Sudah saya periksa',
  locked: 'Buka Kotak dulu',
  lockedHelp: 'Kunci untuk komputer Anda disimpan di Kotak.',
  openVault: 'Buka Kotak',
  setUp: 'Sambungkan komputer ini',
  way: 'Cara menyambungkan',
  first: 'Ini komputer pertama saya',
  another: 'Saya punya kunci pemulihan',
  secret: 'Kode Google',
  secretMissing: 'Tempel kode Google dulu.',
  secretHelp:
    'Buka Google Cloud, pilih “Dalang Kelir Desktop”, lalu “Add secret”. Salin kode barunya dan tempel di sini. Jangan kirim kode ini ke siapa pun.',
  openGoogle: 'Buka Google Cloud',
  recoveryKey: 'Kunci pemulihan',
  recoveryKeyMissing: 'Tempel kunci pemulihan dulu.',
  recoveryKeyHelp:
    'Di komputer yang sudah tersambung, buka Komputer lalu pilih “Salin kunci pemulihan”.',
  signIn: 'Login dengan Google',
  waiting: 'Selesaikan login di browser Anda, lalu kembali ke sini.',
  connected: 'Komputer ini tersambung.',
  yours: 'Komputer Anda',
  thisOne: 'Komputer ini',
  remove: 'Keluarkan',
  removeOf: (name) => `Keluarkan ${name}`,
  removeTitle: (name) => `Keluarkan ${name}?`,
  removeHelp:
    'Komputer itu tidak bisa lagi membaca data baru. Data yang sudah ada di sana tetap ada. Semua komputer lain perlu kunci pemulihan yang baru.',
  removeStolen:
    'Kalau komputernya hilang atau dicuri, hapus juga Dalang Kelir di bagian “Aplikasi pihak ketiga” pada akun Google Anda.',
  removed: (name) => `${name} sudah dikeluarkan. Simpan kunci pemulihan yang baru.`,
  keep: 'Simpan kunci pemulihan',
  keepHelp:
    'Simpan di pengelola kata sandi. Kunci ini menyambungkan komputer baru, dan tidak ada yang bisa memulihkannya. Siapa pun yang memilikinya dan bisa membuka Google Drive Anda dapat membaca semuanya.',
  copy: 'Salin kunci pemulihan',
  copied: 'Kunci pemulihan tersalin. Tempel di pengelola kata sandi Anda.',
  shareKeys: 'API key akun',
  shareKeysHelp:
    'Bagikan kunci dari Kotak ke komputer Anda yang lain, dalam keadaan terenkripsi. Nyalakan juga di sana. Login Claude dan kunci SSH selalu tetap di tempatnya.',
  shareOff: 'Hanya di sini',
  shareOn: 'Bagikan',
  shareKeysWarning:
    'Komputer yang Anda keluarkan tetap menyimpan kunci yang sudah dimilikinya. Kalau komputernya hilang, ganti kuncinya di layanan itu.',
  leave: 'Putuskan komputer ini',
  leaveTitle: 'Putuskan komputer ini?',
  leaveHelp:
    'Kuncinya dihapus dari komputer ini. Kalau ini satu-satunya komputer Anda, simpan dulu kunci pemulihannya. Tanpa itu, data di Google Drive tidak bisa dibuka siapa pun.',
  left: 'Komputer ini sudah diputuskan.',
  signedOut: 'Login dengan Google lagi',
  signedOutHelp:
    'Google mengakhiri login setelah beberapa waktu, untuk sekarang tiap 7 hari. Data dan kunci pemulihan Anda tidak berubah.',
  keyChanged: 'Ada kunci pemulihan baru',
  keyChangedHelp:
    'Sebuah komputer dikeluarkan, jadi semua yang lain perlu kunci baru. Salin di komputer yang mengeluarkannya.',
  useKey: 'Pakai kunci ini',
  missing: 'Data di Google Drive tidak ada',
  missingHelp:
    'Folder “Dalang Kelir” dihapus atau dipindah ke sampah. Pulihkan di Google Drive, atau putuskan komputer ini lalu mulai lagi.',
  offline: 'Google Drive tidak menjawab',
  offlineHelp: 'Tidak ada yang berubah. Periksa koneksi internet lalu coba lagi.',
  checking: 'Memeriksa Google Drive…',
};
