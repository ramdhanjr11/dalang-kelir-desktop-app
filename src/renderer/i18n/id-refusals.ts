import type { Texts } from './en';

export const refusals: Texts['refusals'] = {
  not_allowed: 'Tugas ini belum bisa dipindah ke sana. Mungkin statusnya baru saja berubah.',
  waits_for_other: 'Tugas ini menunggu tugas lain. Selesaikan yang itu dulu.',
  not_found: 'Ini sudah tidak ada. Mungkin baru saja berubah.',
  name_taken: 'Nama itu sudah dipakai proyek lain. Pilih nama yang berbeda.',
  folder_missing: 'Folder itu tidak ada. Pilih folder lain.',
  limit_reached: 'Semua tempat wayang terisi. Jeda salah satu atau tunggu sampai selesai.',
  daily_limit:
    'Batas harian proyek ini habis atau sudah menjadi jatah wayang yang bekerja. Naikkan di Aturan, atau tunggu dulu.',
  no_repository:
    'Wayang butuh repositori Git dengan minimal satu commit di folder proyek. Buat dulu, lalu coba lagi.',
  no_git:
    'Git belum terpasang di komputer ini, padahal wayang membutuhkannya. Pasang dari git-scm.com, buka ulang Dalang Kelir, lalu coba lagi.',
  no_git_name:
    'Git belum tahu nama Anda, jadi hasil kerja wayang tidak bisa disimpan. Di terminal, jalankan git config --global user.name "Nama Anda" dan git config --global user.email "anda@example.com". Lalu coba lagi.',
  no_terminal: 'Terminal tidak bisa dibuka. Pastikan PowerShell berjalan di komputer ini.',
  no_claude: 'Claude Code tidak ada di aplikasi ini. Pasang ulang Dalang Kelir.',
  signed_out: 'Claude sedang keluar. Pilih “Ganti akun” dan masuk di sana, lalu coba lagi.',
  in_terminal: 'Obrolan ini sedang terbuka di Claude Code. Kembali ke obrolan dulu.',
  vault_locked: 'Kotak terkunci. Buka dulu.',
  account_name_taken: 'Nama itu sudah dipakai akun lain. Pilih nama lain.',
  other_account: 'Token ini milik akun lain. Sambungkan akun itu secara terpisah.',
  key_refused: 'Layanannya tidak menerima token ini. Periksa apakah sudah tersalin seluruhnya.',
  server_refused:
    'Server tidak menerima akun ini. Periksa nama penggunanya dan apakah kunci publik Anda sudah ada di server.',
  server_changed:
    'Server menunjukkan sidik jari yang berbeda dari yang Anda konfirmasi. Tanyakan ke penyedia hosting Anda sebelum melanjutkan.',
  no_connection: 'Layanannya tidak bisa dihubungi. Periksa koneksi internet lalu coba lagi.',
  no_repository_there:
    'Folder proyek ini belum punya repositori di layanan ini. Tambahkan dulu sebagai remote “origin”.',
  no_encryption:
    'Komputer ini sedang tidak bisa mengenkripsi kunci, jadi tidak ada yang disimpan. Nyalakan ulang lalu coba lagi.',
  wrong_password: 'Kata sandinya salah, atau filenya rusak.',
  other_computer: 'Wayang di proyek ini berjalan di komputer lain. Lakukan ini di sana.',
  key_missing: 'Kunci akun ini tidak ada di komputer ini. Tambahkan di Kotak.',
  no_issue_account: 'Belum ada akun di proyek ini yang boleh membaca isu. Izinkan satu di Kotak.',
  issues_refused: 'Layanannya menolak. Periksa apakah tokennya boleh membaca isu repositori ini.',
  sync_first:
    'Komputer lain mungkin sudah melanjutkan proyek ini. Buka Kotak, lalu tunggu Komputer selesai sinkron dulu.',
  push_failed:
    'Pekerjaannya tidak bisa di-push, jadi belum ada yang pindah. Periksa apakah proyek punya remote bernama origin dan Git sudah login.',
  fetch_failed:
    'Pekerjaannya tidak bisa diambil. Periksa koneksi internet dan apakah Git sudah login di sini.',
  other_repository:
    'Folder ini tidak berisi pekerjaan yang sudah di-push. Pilih folder proyek ini, dengan repositori yang sama.',
  google_offline: 'Google Drive tidak menjawab. Periksa koneksi internet lalu coba lagi.',
  google_signed_out: 'Google mengakhiri login ini. Login lagi.',
  google_refused:
    'Google menolak. Login lagi dan izinkan Dalang Kelir memakai filenya sendiri di Google Drive.',
  secret_refused: 'Google tidak menerima kode ini. Periksa apakah sudah tersalin seluruhnya.',
  sign_in_stopped: 'Login dihentikan sebelum selesai. Tidak ada yang berubah.',
  sync_exists:
    'Akun Google ini sudah punya data Dalang Kelir. Pilih “Saya punya kunci pemulihan”. Kalau kuncinya hilang, hapus folder “Dalang Kelir” di Google Drive lalu mulai lagi.',
  sync_missing:
    'Akun Google ini belum punya data Dalang Kelir. Login dengan akun yang dipakai komputer lain.',
  bad_recovery_key: 'Kunci pemulihan ini tidak lengkap. Salin lagi.',
  other_recovery_key:
    'Kunci pemulihan ini sudah tidak dipakai. Salin yang terbaru di komputer lain.',
  not_a_backup: 'File ini bukan cadangan yang bisa dibaca versi ini.',
  still_working: 'Masih ada yang bekerja di proyek ini. Jeda dulu wayangnya.',
  work_elsewhere:
    'Tugas yang belum selesai punya hasil kerja di folder lama, dan folder ini tidak mengenalnya. Pilih folder dengan repositori yang sama, atau selesaikan dulu tugas itu.',
  work_changed:
    'Pekerjaannya berubah sejak Anda melihatnya, jadi tidak ada yang ditambahkan. Lihat lagi perubahannya.',
  project_in_the_way:
    'Folder proyek Anda punya file yang belum tersimpan di Git dan juga diubah pekerjaan ini, atau penggabungan yang belum selesai. Tidak ada yang diubah. Commit atau simpan dulu perubahan Anda, lalu coba lagi.',
  failed: 'Tidak berhasil, dan tidak ada yang berubah. Coba lagi.',
};
