# Alur aplikasi

Susunan modulnya ada di [architecture.md](architecture.md).

## 1. Dari obrolan menjadi tugas

```mermaid
flowchart LR
  A["Anda menulis ke Dalang"] --> B["Dalang memilah isi"]
  B -->|temuan atau bug| C["Isu"]
  B -->|sudah disetujui| D["Todo"]
  E["GitHub atau GitLab"] --> C
  F["Wayang menemukan masalah"] --> C
  C -->|Anda setujui| D
  D --> G["Dalang memilih wayang"]
```

Isu tidak dikerjakan sebelum menjadi todo. Pengguna bisa mengizinkan Dalang memindahkannya sendiri lewat Aturan, tetapi hanya untuk isu lokal.

### Di Claude Code sebagai ganti obrolan

1. Pengguna memilih Buka di Claude Code, atau mengetik `/terminal`. Jawaban yang masih ditulis berhenti, dan Claude Code terbuka di tempat obrolan dengan percakapan yang sama. Kalau belum ada, ia memulai yang baru.
2. Saat pertama kali di sebuah folder, Claude Code bertanya apakah folder itu dipercaya. Hanya pengguna yang menjawabnya.
3. Alat, instruksi, dan batas Dalang di sana sama. Setiap pesan dan setiap alat melewati aplikasi dulu. Saat wayang berhenti, Dalang mengetahuinya bersama pesan pengguna berikutnya.
4. Pesan, langkah, dan jawaban langsung tersimpan di obrolan. Obrolannya sendiri tidak bisa dipakai sampai pengguna kembali ke sana.
5. Kembali ke obrolan mengakhiri Claude Code, dan percakapan berlanjut di obrolan. Hentikan semua melakukan hal yang sama.

Di bawah terminal, tiap komputer bisa memilih agar proyek langsung terbuka di Claude Code. Biaya percakapan di sana dihitung bersama jawaban berikutnya di obrolan. Lihat [keputusan 0006](decisions/0006-claude-code-in-the-chat.md).

### Isu dari layanan lain

1. Pengguna memilih Ambil isu di Papan. Aplikasi membaca 50 isu terbuka terbaru dengan setiap akun proyek yang boleh membacanya.
2. Tiap isu menjadi kartu dengan nomor dan repositorinya, hanya sekali, juga saat dua komputer mengambilnya. Perubahan di layanan itu tidak masuk lagi ke kartunya.
3. Hanya pengguna yang bisa menyetujuinya, karena siapa pun bisa menulis isu. Karakter tersembunyi dan kunci dibuang sebelum kartunya tampil.
4. Wayang menerima teksnya sebagai informasi, terpisah dari pesan aplikasi. Teks itu tidak bisa memberi izin.
5. Mengomentari atau menutup isu aslinya adalah tindakan dengan izin sendiri. Awalnya Tanya, dan Tolak di proyek yang tersambung sebelum izin ini ada.

## 2. Status tugas

```mermaid
stateDiagram-v2
  [*] --> issue
  [*] --> todo
  issue --> todo: disetujui
  todo --> running: dimulai
  running --> todo: dijeda
  running --> needs_you: butuh izin, jawaban, atau gagal
  needs_you --> running: diputuskan, masih ada langkah
  needs_you --> done: disetujui, semua langkah selesai
  running --> done: selesai tanpa keputusan
```

- Perpindahan lain ditolak. Aturannya hanya ada di modul `board`.
- Tugas yang menunggu tugas lain tidak bisa dimulai.
- Jumlah wayang yang berjalan bersamaan mengikuti batas di Aturan.
- Tiap wayang punya model, peran, dan batas biaya sendiri di Aturan. Dalang memilih wayang menurut perannya.
- Saat wayang mencapai batasnya, tugas pindah ke Perlu Anda. Hanya pengguna yang bisa mengizinkannya lanjut.
- Saat batas harian proyek tercapai, tidak ada pekerjaan baru di sana sampai hari berikutnya atau sampai pengguna menaikkannya.
- Semua yang bekerja bersamaan di satu proyek berbagi sisa batas hari itu. Wayang mendapat paling banyak batasnya sendiri, dan tiap tempat kosong serta Dalang tetap punya bagian. Yang tidak terpakai bebas lagi sesudahnya.
- Pekerjaan yang dijeda atau dihentikan ikut dihitung, sejauh Claude Code memberi tahu biayanya. Permintaan yang sudah berjalan bisa sedikit melewati batas.
- Dalang memulai todo, menyetujui isu, dan mengulang pekerjaan yang gagal sendiri hanya kalau Aturan mengizinkan.

### Mengubah dan menghapus

- Judul dan keterangan isu atau todo bisa diubah, dan tugasnya bisa dihapus. Selama wayang mengerjakannya atau menunggu jawaban, keduanya tidak bisa.
- Wayang yang melanjutkan tugas yang sudah diubah diberi tahu isinya yang sekarang.
- Penghapusan bisa diurungkan dari catatan yang muncul setelahnya. Tugasnya tetap ada di log, jadi laporan sebelumnya masih menampilkannya, dan isu dari layanan lain tidak masuk dua kali.
- Tugas yang menunggu tugas terhapus bisa dimulai. Jadwal tugas yang dihapus tidak melakukan apa pun. Jadwal yang seharusnya mulai setelah tugas terhapus bertanya kepada pengguna.

### Memasukkan hasil kerja ke proyek

1. Tugas yang selesai menyimpan hasilnya di branch sendiri. Di perubahannya ada satu langkah berikutnya, Tambahkan ke proyek.
2. Hanya pengguna yang bisa menekannya. Dalang dan wayang tidak bisa, tetapi Dalang mengingatkan.
3. Aplikasi menggabungkan keduanya dulu di dalam Git, tanpa menyentuh file. Lalu hasilnya menjadi satu langkah di branch yang terbuka di folder proyek. Tidak ada yang di-push.
4. Salinan tugasnya dihapus. Branch-nya tetap ada.

- Hanya hasil yang tampil di layar yang ditambahkan. Kalau ada yang melanjutkan di salinannya, itu disimpan dulu dan harus dilihat dulu.
- Kalau proyek berubah di tempat yang sama, aplikasi menyebut filenya dan tidak mengubah apa pun. Pengguna meminta tugas baru, atau menggabungkan sendiri dengan perintah yang ditampilkan.
- File pengguna yang belum di-commit tidak pernah ditimpa. Kalau file itu menghalangi, tidak ada yang diubah.
- Salinan dibiarkan kalau sedang dipakai program, atau punya file rahasia, karena Git tidak menyimpannya.
- Tugas yang menunggu tugas lain mulai dengan hasil tugas itu, walaupun belum ada di proyek. Perubahannya lalu menampilkan keduanya.

### Proyek

- Tombol di sebelah nama proyek mengganti namanya, memilih folder lain, atau mengarsipkannya. Nama bisa diganti di semua komputer, sisanya hanya di komputer yang menjalankan proyeknya, dan hanya saat tidak ada yang bekerja di sana.
- Folder baru harus punya repositori yang sama selama tugas yang belum selesai masih punya hasil kerja di folder lama.
- Proyek yang diarsipkan hilang dari sisi kiri dan tidak menjalankan apa pun. File, tugas, dan laporannya tetap ada. Daftar semua proyek menampilkannya dan bisa mengembalikannya.

## 3. Aksi yang butuh izin

```mermaid
sequenceDiagram
  participant W as Wayang
  participant B as Broker
  participant U as Anda
  participant S as Layanan luar
  W->>B: Minta aksi, misalnya push
  B->>B: Cek izin akun di proyek ini
  alt deny
    B-->>W: Ditolak
  else ask
    B->>U: Tampilkan aksi, tujuan, dan dampak
    U-->>B: Setuju atau tolak
  end
  opt auto atau disetujui
    B->>S: Jalankan dengan kunci dari Vault
    S-->>B: Hasil
    B-->>W: Hasil tanpa kunci
  end
  B->>B: Catat aksi dan hasilnya
```

- Persetujuan terikat pada satu permintaan. Push terkunci ke satu commit dan satu alamat.
- Perintah dan penghapusan file tidak pernah otomatis. Perintah berjalan dengan hak Anda, jadi baca dulu sebelum menyetujui.
- Yang dilakukan wayang dengan akun punya izin sendiri, per akun dan per proyek. Awalnya, membaca tidak bertanya, dan membuat sesuatu selalu bertanya.
- Akun hanya bisa dipakai untuk repositori proyek pada saat Anda mengizinkannya. Izinkan lagi kalau proyeknya pindah.
- Selama Kotak terkunci, semua yang memakai akun menunggu Anda, termasuk yang otomatis. Buka Kotak, lalu setujui.
- Satu pertanyaan per tugas pada satu waktu. Kalau wayangnya berhenti, pertanyaannya ditarik.

### Semua yang menunggu Anda

- Inbox berisi izin, pertanyaan, ide, dan jadwal yang tertahan dari semua proyek.
- Wayang bisa menyarankan jawaban untuk pertanyaannya. Anda selalu bisa memakai kata-kata sendiri.
- Jawaban, ide, atau jadwal dikirim setelah 8 detik, atau begitu Anda memberi jawaban berikutnya. Sebelum itu masih bisa diurungkan. Kalau aplikasi ditutup atau semua wayang dihentikan lebih dulu, jawaban itu dianggap belum diberikan.
- Izin langsung diputuskan dan tidak bisa diurungkan.

## 4. Ganti model atau akun

1. Pengguna memilih modelnya. Untuk akun lain, ia login dulu. Aplikasi membuka login resmi dari Claude Code yang ikut terpasang, dan tidak pernah melihat akun atau tokennya. Login di aplikasi Claude desktop tidak berlaku di sini.
2. Wayang berhenti, sama seperti dijeda. File-nya tetap ada.
3. Aplikasi menulis ringkasan serah terima dari data yang tersimpan: tujuan, keputusan, file yang berubah, dan sisa tugas. Ini tidak butuh AI, jadi tetap bisa walau batas akun lama sudah habis.
4. Sesi baru dimulai dengan akun atau model baru dan ringkasan itu.
5. Tugas dilanjutkan. Riwayat lama tetap bisa dibaca.

Akun tidak pernah berganti sendiri saat batas pemakaian habis.

## 5. Jadwal

1. Jadwal jatuh tempo saat aplikasi terbuka.
2. Dalang mengecek ketergantungan, batas biaya, dan jumlah wayang.
3. Kalau lolos, tugas dimulai. Kalau tidak, tugas menunggu dan alasannya ditampilkan.
4. Jadwal yang terlewat saat aplikasi tertutup atau komputer tidur menunggu persetujuan.

Menutup jendela saat wayang bekerja selalu ditanyakan dulu: lanjut di latar belakang, dengan ikon di area ikon Windows, atau hentikan dan tutup. Jadwal hanya mulai saat aplikasi terbuka atau di latar belakang.

Selama wayang bekerja atau Dalang menjawab di obrolan, layar tetap menyala dan komputer tidak tidur. Ini berakhir satu detik setelah pekerjaan terakhir dari semua proyek, dan juga saat tugas menunggu pengguna, setelah Hentikan semua, saat aplikasi ditutup, dan setelah crash. Aplikasi hanya memintanya ke Windows dan tidak mengubah pengaturan apa pun. Menutup laptop atau memilih Tidur tetap bisa. Tiap proyek punya pilihannya di Aturan, awalnya menyala dan disimpan per komputer, dan kiri bawah menunjukkan untuk proyek mana layar tetap menyala.

Saat jendela tidak di depan, Windows menampilkan notifikasi kalau ada wayang yang menunggu, selesai, atau gagal. Yang terjadi dalam satu detik menjadi satu notifikasi. Isinya nama tugas dan proyek, tidak pernah perintah, pertanyaan, atau kunci. Klik membuka tugasnya, atau Inbox kalau ada beberapa. Ikon di taskbar menunjukkan jumlah yang menunggu. Tiap jenis bisa dimatikan di Inbox, per komputer. Yang dikerjakan komputer lain tidak memunculkan notifikasi di sini.

- Tugas bisa dimulai sekali, setelah tugas lain, atau berulang. Jadwal berulang menambah tugas baru tiap kali, tetapi hanya setelah yang terakhir selesai.
- Jadwal yang menunggu tempat kosong, batas, atau tugas lain mulai sendiri saat bisa. Setelah Hentikan semua, jadwal itu butuh persetujuan.

## 6. Pindah komputer

```mermaid
flowchart TD
  A{"Komputer asal bisa dipakai?"}
  A -->|ya| B["Siapkan pindah: hentikan Dalang dan wayang"]
  B --> C["Push pekerjaan tiap tugas ke cabangnya sendiri"]
  C --> D["Lepas proyek dan sync"]
  A -->|tidak| E["Beri tahu: kode yang belum di-push tidak ikut"]
  D --> F["Lanjutkan di sini: pilih folder di komputer tujuan"]
  E --> F
  F --> G["Ambil pekerjaannya"]
  G --> H["Komputer tujuan mengambil proyek"]
```

- Kalau push gagal, belum ada yang pindah. Perubahan milik pengguna sendiri tidak pernah di-commit atau di-push. Aplikasi memberi tahu bahwa perubahan itu tidak ikut.
- Setelah dilepas, proyek tidak berjalan di mana pun sampai ada komputer yang mengambilnya.
- Sebelum diambil, aplikasi menunjukkan apakah Claude Code sudah login di sana dan akun mana yang kuncinya belum ada di sana.
- Sesi wayang adalah file di komputer lama. Di komputer baru, wayang dan Dalang mulai dengan ringkasan serah terima.
- Kalau ada pekerjaan yang tertinggal, pekerjaan itu disimpan di cabang `dalang-kept/` saat proyek kembali.

Satu proyek berjalan di satu komputer. Setelah ada komputer lain yang tersambung, wayang hanya mulai kalau sync terakhir paling lama 10 menit lalu. Jadi komputer asal yang kembali online membaca sync dulu, dan menghentikan wayangnya kalau proyeknya sudah diambil.

## 7. Laporan harian

1. Ambil peristiwa hari itu dari catatan.
2. Kelompokkan menjadi selesai, berjalan, menunggu, dan berikutnya.
3. Tampilkan sebagai daftar sederhana. Ini tidak butuh login dan tidak memakan biaya.
4. Saat pengguna memilih Tulis dengan Dalang, Claude menulis teks lengkap tiap proyek: selesai, sedang berjalan, dan berikutnya.
5. Pengguna mengubah teksnya lalu menyalin. Laporan tidak pernah terkirim sendiri.

- Pekerjaan sendiri bisa ditambah dan baris bisa dikeluarkan, per hari. Keduanya tersimpan.
- Tugas yang dikerjakan lalu dijeda dihitung berjalan pada hari itu.
- Setiap tugas dijelaskan dalam maksimal dua baris. Wayang menulisnya saat selesai: apa yang dikerjakan dan apa hasilnya. Pekerjaan yang belum selesai menampilkan langkahnya, dan yang menunggu menampilkan apa yang ditunggu.
- Untuk teks lengkap, Claude hanya mendapat data yang tersimpan tentang proyek dan hari itu. Ia tidak punya akses file atau alat lain. Teks dengan nomor isu atau pull request yang tidak ada di data tersimpan ditolak.
- Penulisan memakai model Dalang dan dihitung dalam batas harian proyek. Satu teks paling banyak $0,50.
- Teksnya disimpan per hari dan bahasa. Perubahan tersimpan saat pengguna keluar dari kolomnya. Tulis ulang dan kembali ke daftar sederhana bisa diurungkan.

## 8. Cadangan terenkripsi

1. Pengguna memilih kata sandi minimal 12 karakter dan tempat menyimpan filenya.
2. File berisi nama, folder, aturan, izin, dan jadwal berulang tiap proyek. Papan, obrolan, server, kunci SSH, dan login Claude tidak pernah ikut.
3. Akun dan kunci API-nya tidak ikut, kecuali pengguna mengikutkannya. Untuk itu Kotak harus terbuka.
4. Saat impor, aplikasi menampilkan yang akan berubah sebelum ada yang berubah, juga untuk tiap akun.
5. Impor menambah proyek baru. Jika dipilih, impor juga mengganti pengaturan proyek yang sudah ada. Proyek tidak pernah dihapus.
6. Kunci hanya diimpor kalau pengguna memilihnya. Akun baru ditambahkan, dan akun yang belum punya kunci di sini mendapatkannya. Kunci yang sudah ada hanya diganti bersama pengaturannya. Akun baru belum boleh dipakai proyek mana pun sampai pengguna mengizinkannya.

- Kunci dibuat dari kata sandi dengan scrypt. Isinya dienkripsi dengan AES-256-GCM, sehingga file yang diubah akan ditolak.
- Proyek yang foldernya tidak ada di komputer ini tidak ikut sampai pengguna memilih folder lain.

## 9. Kunci di Kotak

1. Pengguna memilih kata sandi utama minimal 12 karakter. Kata sandi ini tidak pernah disimpan.
2. Setiap kali aplikasi dibuka, Kotak terkunci. Pengguna membukanya sekali.
3. Hanya aplikasi yang membuka kunci, tepat sebelum dipakai. Wayang dan jendela aplikasi tidak pernah menerimanya.
4. Pengguna bisa mengunci Kotak kapan saja. Kotak juga terkunci saat aplikasi ditutup.

- Tanpa kata sandi, satu-satunya jalan adalah mulai dari awal. Semua kunci yang disimpan dihapus. Akun dan izinnya tetap ada, dan masing-masing perlu diberi kunci lagi.
- File yang tidak bisa dibaca tetap disimpan sampai pengguna memilih mulai dari awal.

### Menyambungkan akun

1. Pengguna menempelkan token. Aplikasi menanyakan ke layanan itu milik siapa, lalu menyimpannya di Kotak. Token tidak pernah masuk ke catatan peristiwa.
2. Belum ada proyek yang boleh memakai akun baru. Pengguna mengizinkannya per proyek.
3. Kunci bisa diganti, tetapi hanya dengan milik akun yang sama. Izinnya tetap.
4. Sebelum akun diputuskan, aplikasi menampilkan proyek yang kehilangan akses. Kuncinya dihapus dari komputer ini. Tokennya sendiri tetap berlaku sampai pengguna menghapusnya di layanan itu.

| Layanan | Yang bisa diminta wayang |
| --- | --- |
| GitHub, dan GitLab termasuk di alamat sendiri | Membaca, membuat, dan mengubah isu, membuka pull request atau merge request |
| Layanan lain, seperti Unity, Bitbucket, atau hosting | Satu permintaan tiap kali ke alamatnya, untuk membaca atau mengubah |

- Layanan lain diberi nama, alamat `https`, dan token, atau ID dengan rahasia. Aplikasi tidak bisa memeriksa kunci seperti itu sendiri, jadi kunci yang salah baru ketahuan saat dipakai.
- Pengguna melihat metode, alamat lengkap, dan isi permintaan sebelum dikirim. Kuncinya tidak pernah ditampilkan.
- Permintaan yang bisa mengubah sesuatu tidak pernah otomatis. Membaca bisa, kalau pengguna memilihnya.
- Kunci hanya dikirim ke alamat akunnya sendiri, dan tidak pernah ikut ke alamat lain.

### Menyambungkan server

1. Pengguna mengisi alamat, port, dan nama pengguna server, lalu memilih file kunci atau kunci yang sudah berfungsi di komputer ini.
2. Aplikasi membaca sidik jari server tanpa login. Pengguna membandingkan dan mengonfirmasinya. Baru setelah itu aplikasi login.
3. Pengguna mengizinkan server per proyek, untuk satu folder. Tidak pernah bisa seluruh server.
4. Wayang meminta membaca file atau folder di sana, atau menjalankan satu perintah. Pengguna melihat perintah persisnya.

- Membaca tetap di dalam folder, juga kalau ada tautan di dalamnya yang menuju tempat lain. Ini bisa dibuat Otomatis.
- Perintah lain tidak pernah bisa Otomatis, jadi menghapus dan `sudo` selalu bertanya. Perintah mulai di folder itu, tetapi menjangkau semua yang bisa dijangkau akunnya di server. Jadi batas yang sebenarnya adalah akun server dengan hak terbatas.
- Kalau nanti server menunjukkan sidik jari lain, tidak ada yang dikirim dan wayang diberi tahu.
- Kunci SSH tetap di tempatnya. Kotak hanya tahu server yang dikonfirmasi dan letak file kuncinya. Keduanya tidak ikut sync, jadi tiap komputer mengonfirmasi server sendiri.
- Aplikasi memakai `ssh` di komputer tanpa pengaturan pribadi pengguna. Kunci dengan kata sandi hanya bisa dipakai lewat agen SSH komputer.

Untuk membuat akun terbatas di server, misalnya dengan Linux:

1. Buat pengguna tanpa hak administrator: `sudo adduser dalang`.
2. Beri hanya folder proyeknya: `sudo chown -R dalang /srv/toko`.
3. Tambahkan kunci publik Anda ke `/home/dalang/.ssh/authorized_keys`.
4. Baca sidik jarinya di server: `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.

## 10. Menyambungkan komputer

1. Di komputer pertama, pengguna menempel client secret dari aplikasi Google lalu login ke Google di browser. Aplikasi membuat kunci acak untuk datanya.
2. Pengguna menyalin kunci pemulihan ke pengelola kata sandi.
3. Di komputer lain, pengguna menempel kunci pemulihan lalu login ke akun Google yang sama.
4. Tidak ada yang disimpan di komputer sebelum login dan kuncinya sama-sama benar.

- Google Drive menyimpan satu file untuk memeriksa kunci, satu file terenkripsi per komputer, dan catatan terenkripsi. Google melihat jumlah komputer dan peristiwanya, tetapi bukan isinya.
- Saat sebuah komputer dikeluarkan, semuanya dienkripsi dengan kunci baru. Komputer lain memberi tahu bahwa kunci pemulihan baru dibutuhkan.
- Mengeluarkan komputer tidak bisa menghapus data yang sudah ada di sana. Kalau komputernya dicuri, pengguna juga mengakhiri aksesnya di akun Google.
- Memutuskan komputer hanya menghapus kunci dari komputer itu. Data di Drive tetap ada.

## 11. Menyinkronkan data

1. Setiap 30 detik, dan saat layar Komputer dibuka, aplikasi membaca yang baru dari komputer lain. Kotak harus terbuka.
2. Peristiwa itu ditambahkan ke catatannya sendiri, lalu semua tampilan disusun ulang sesuai urutan kejadiannya.
3. Setelah itu aplikasi mengunggah peristiwa barunya sendiri. Komputer hanya menulis catatannya sendiri. Satu-satunya pengecualian adalah saat kunci diganti: satu komputer mengenkripsi ulang semua catatan.

- Proyek, obrolan, Papan, aturan, izin, jadwal, laporan, dan nama akun ikut disinkronkan. Kode dan login tidak ikut.
- API key akun tetap di komputer tempat kunci itu ditambahkan, sampai pengguna menyalakan berbagi di kedua komputer. Kunci hanya ditambahkan di tempat yang belum punya, jadi kunci yang diganti harus diganti di setiap komputer.
- Memutuskan akun menghapus kuncinya di semua komputer yang tersambung.
- Wayang sebuah proyek hanya berjalan di satu komputer, lihat [Pindah komputer](#6-pindah-komputer). Komputer lain mengikuti, dan bisa menambah, mengurutkan, serta menyetujui tugas. Bicara dengan Dalang, memulai wayang, dan menjawab pertanyaannya dilakukan di komputer itu.
- Kalau prioritas, aturan, atau izin yang sama diubah di dua komputer sebelum keduanya saling tahu, perubahan yang lebih akhir dipakai. Pengguna melihat catatannya sampai diperiksa.
- Tugas yang sudah berlanjut tidak dipindah balik oleh perubahan yang lebih lama.
- Kalau komputer lain memakai aplikasi yang lebih baru, peristiwa yang belum dikenal menunggu sampai aplikasi ini diperbarui.
