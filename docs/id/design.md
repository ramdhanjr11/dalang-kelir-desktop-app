# Sistem desain Dalang Kelir

Gaya: glassmorphism gelap dan tenang. Komponen dibuat sendiri, tanpa framework UI. Contoh jadinya ada di [daftar layar](screens.md).

Nilai token hanya ditulis di [design/tokens.css](../../design/tokens.css). Dokumen ini menjelaskan cara memakainya. Kalau keduanya berbeda, `tokens.css` yang benar.

## Prinsip

1. **Baca, putuskan, lanjut.** Hal yang butuh pengguna selalu di atas.
2. **Kaca untuk wadah, isi tetap jelas.** Maksimal dua lapis kaca, dan kode memakai latar hampir solid.
3. **Warna punya arti.** Jangan memakai warna status sebagai hiasan.
4. **Ringkas dulu.** Rincian muncul saat dibuka.

## Warna

| Arti | Token | Contoh |
|---|---|---|
| Menunggu keputusan | `--ask*`, `--attention` | Approve push, izin Ask |
| Mulai, izinkan, berjalan | `--go*` | Start now, izin Auto |
| Hapus, cabut, tolak, hentikan | `--danger*` | Remove, Stop all, izin Deny |
| Aksi utama | `--action` | Send, Connect an account |
| Aksi biasa | `--fill` | Cancel, Pause |
| Teks utama dan pendukung | `--text`, `--text-soft` | Judul, keterangan |
| Ikon kolom | `--issues`, `--todo`, `--go-solid` | Isu, Todo, Berjalan |
| Latar proyek | `--project-main`, `--project-second` | Gunungan di belakang layar |
| Tanda wayang | `--agent` | Inisial di tugas yang berjalan |
| Batang grafik | `--chart` | Biaya per hari |

- Satu area hanya punya satu tombol utama putih.
- Kontras teks minimal 4,5:1.
- Tiap proyek punya satu warna gunungan di latar sebagai penanda tempat. Pasangan warnanya ada di `design/tokens.css` dan berulang setelah enam proyek.

## Logo

Logonya gunungan dengan pohon hayat. Batangnya Dalang, dan cabangnya wayang. Filenya ada di `design/logo/`, dan ikon aplikasinya di `build/`.

| Tempat | Gambar |
|---|---|
| Ikon aplikasi mulai 64 px | `build/icon.svg`, pohon lengkap |
| Ikon aplikasi 48 px | `icon-48.svg`, tiga cabang |
| Ikon aplikasi 32 px ke bawah | `icon-small.svg`, bentuk sederhana |
| Di dalam aplikasi, sampai 32 px | Komponen `Logo`, bentuk sederhana tanpa kotak |
| Dengan nama, di latar gelap dan terang | `mark.svg` dengan nama putih, `mark-on-light.svg` dengan nama gelap |
| Satu warna | `mark-black.svg` atau `mark-white.svg` |

- Logonya kuning walaupun tidak ada yang menunggu pengguna. Hanya logo yang boleh begitu.
- Jangan memutar, meregangkan, atau mengganti warnanya.
- `build/icon.ico` berisi semua ukuran dari 16 sampai 256 px. Buat ulang kalau gambarnya berubah.

## Susunan

Layar kerja punya tiga bagian:

| Bagian | Isi |
|---|---|
| Kiri | Pencarian, Inbox, Pemakaian, Laporan harian, Kotak, dan proyek beserta wayangnya |
| Tengah | Obrolan dengan Dalang, Claude Code sebagai gantinya, atau layar yang dibuka |
| Kanan | Pekerjaan: Papan, Wayang, dan Perubahan |

- Bagian kanan bisa ditutup. Obrolan saja selalu cukup untuk melanjutkan.
- Tiap bagian bergulir sendiri, dan kolom tulis selalu terlihat. Bagian yang bergulir punya `position: relative`, karena tanpa itu label tersembunyi di dalamnya membuat seluruh halaman lebih panjang.
- Teks dari luar, seperti judul atau nama file, bisa berupa satu kata yang sangat panjang. Biarkan terpotong ke baris baru dengan `overflow-wrap: anywhere`.
- Grafik memakai satu warna, `--chart`, menampilkan nilainya saat disorot dan dengan tombol panah, serta bisa dibaca sebagai tabel.

## Huruf

Plus Jakarta Sans untuk semua teks dan JetBrains Mono untuk kode, perintah, dan alamat. Di aplikasi, font disimpan lokal.

| Dipakai untuk | Ukuran | Tebal |
|---|---|---|
| Judul layar | 24 px, `--font-title` | 700 |
| Judul dialog | 18 px, `--font-heading` | 700 |
| Judul panel | 15 px, `--font-panel` | 600 |
| Isi | 14 px, `--font-body`, jarak baris 1,5 | 400 |
| Keterangan | 13 px, `--font-support` | 400 |
| Teks terkecil | 12 px, `--font-small` | 400 |

## Komponen

| Komponen | Aturan |
|---|---|
| **GlassPanel** | `--glass`, `--blur`, garis `--line`, radius `--r-panel`. Wadah utama di layar |
| **Card** | `--card`, radius `--r-card`, tanpa blur tambahan |
| **Button** | Varian `primary`, `normal`, `go`, `ask`, `danger`. Setinggi `--control`, 34 px |
| **Logo** | Bentuk sederhana logo, untuk ukuran kecil. `Gunungan` hanya untuk latar |
| **IconButton** | `--control-icon`, 32 x 32 px, area klik terkecil, dan selalu punya `aria-label` |
| **Segmented** | 2–4 pilihan yang saling menggantikan. Lebih dari itu pakai Select |
| **PermissionSwitch** | Deny, Ask, Auto. Aksi berisiko hanya punya Deny dan Ask |
| **Select** | Panah berjarak 11 px dari tepi kanan |
| **TextField** | Label selalu terlihat. Error di bawahnya menjelaskan cara memperbaiki. Hanya kolom pesan di obrolan yang menyembunyikan labelnya, karena teks contohnya sudah menjelaskan |
| **PasswordField** | Untuk semua kata sandi dan kunci. Tersembunyi di awal dan setelah dikirim, dengan tombol mata untuk melihat yang diketik |
| **FinishedTasks** | Terlipat di bawah kolom Papan penuh. Yang terbaru di atas, masing-masing membuka pekerjaannya |
| **ClaudeSignIn** | Membuka login resmi Claude Code. Tampil di semua tempat yang bermasalah karena belum login |
| **FolderField** | Menampilkan folder yang dipilih. Folder hanya bisa dipilih, tidak diketik |
| **NewPasswordForm** | Untuk kata sandi yang tidak bisa dipulihkan. Diketik dua kali, dan teks di bawahnya menjelaskan tempat menyimpannya |
| **Checkbox** | 22 px, seluruh baris bisa diklik |
| **Dialog** | `--sheet` solid di atas `--scrim`. Esc dan klik di sebelahnya menutup. Kalau ada teks yang diketik, klik tidak berpengaruh dan Esc atau Batal bertanya dulu, fokus masuk saat dibuka dan kembali saat ditutup |
| **CloseButton** | Menutup dialog tempatnya berada, dengan pertanyaan yang sama. Pakai untuk Batal dan Tutup |
| **ErrorBoundary** | Menggantikan bagian yang gagal, dengan Coba lagi. Bagian lain tetap berjalan |
| **ConfirmDelete** | Dialog yang menyebutkan apa yang hilang sebelum sesuatu dihapus permanen. Tombol merahnya menyebut tindakannya |
| **DecisionBanner** | Kuning, di atas isi. Berisi aksi, tujuan, dampak, dan perintah persisnya |
| **TaskCard** | Judul, prioritas, dan sumber. Saat berjalan ditambah langkah dan nama wayang |
| **StepProgress** | Langkah nyata, misalnya "3 of 5 steps". Jangan memakai persentase perkiraan |
| **SourceTag** | `GitHub #112`, `GitLab #42`, atau `Local` |
| **CountBadge** | Angka kuning, hanya untuk jumlah yang menunggu pengguna |
| **ProjectList** | Maksimal 3 proyek tersemat beserta wayangnya yang bekerja, sisanya lewat daftar dengan pencarian |
| **AnswerFields** | Menjawab pertanyaan dengan jawaban yang disarankan atau kata-kata sendiri. Dipakai di Papan, di samping obrolan, dan di Inbox |
| **KindTag** | Jenis hal di Inbox. Kuning kalau ada wayang yang menunggunya |
| **DayChart** | Satu batang untuk tiap hari, dengan garis batas kalau ada. Sekali Tab, lalu tombol panah, Home, dan End |
| **SearchDialog** | Ctrl+K: semua proyek, layar, dan tindakan, dicari dari namanya. Fokus tetap di kolom saat tombol panah memilih |
| **OptionList** | Daftar yang isinya dipilih dengan tombol panah sementara fokus tetap di kolom. Dipakai Pencarian dan perintah yang dibuka `/` di chat. `useOptions` menangani tombolnya |
| **Keys** | Pintasan di samping tindakannya. Semua pintasan ditentukan di `shortcuts.ts` |
| **StatusNote** | Satu pesan di sudut kanan bawah jendela, tidak pernah menutupi chat, dengan ikon dan warna untuk selesai, masalah, atau butuh Anda. Tampilkan dengan `useReport` atau `useNote`. Hanya yang selesai hilang sendiri, setelah 6 detik, atau 12 kalau ada Urungkan. Yang bisa diurungkan tidak bertanya dulu. Paling banyak tiga ditumpuk |
| **SidePanel** | Pekerjaan di samping obrolan: Papan, Wayang, Perubahan. Lebarnya tetap saat bergerak masuk atau keluar, dan tidak bisa difokus saat tersembunyi |
| **Markdown** | Teks AI beserta formatnya. HTML tetap teks, gambar tidak dimuat, dan tautan menunjukkan alamatnya lalu terbuka di browser biasa |

Butuh komponen baru? Pastikan kombinasi di atas tidak cukup, lalu tambahkan ke tabel ini pada PR yang sama.

## Gerakan

Gerakan menunjukkan apa yang berubah. Singkat, halus, dan tidak pernah menghalangi.

| Token | Dipakai untuk |
|---|---|
| `--motion-fast` | Reaksi, seperti saat tombol disentuh atau ditekan |
| `--motion` | Hal kecil yang muncul, hilang, atau berubah |
| `--motion-slow` | Yang berpindah tempat, seperti kartu atau progres langkah |

- Semua gerakan memakai token ini dan `--ease`. Nilainya menjadi 0 saat `prefers-reduced-motion` aktif, sehingga semua gerakan mati.
- Aksi, teks, dan fokus keyboard langsung berubah. Gerakan hanya mengikuti.
- Item yang berpindah diberi `data-glide` berisi ID-nya, di dalam wadah yang memakai `useGlide`. Item yang hilang memakai `useLeaveSoftly`.
- Gerakkan hanya `transform` dan `opacity` supaya tetap mulus. Tanpa putaran terus-menerus, pantulan, atau gerakan sebagai hiasan.
- Splash screen adalah satu-satunya pengecualian. Layar itu menyambut pengguna sekitar satu detik saat aplikasi dibuka, tidak pernah menghalangi klik atau tombol, dan tidak muncul lagi setelah crash. Letaknya di `index.html` dan `app/splash.css`, supaya terlihat sebelum aplikasinya selesai dimuat.

## Kata-kata

- UI berbahasa Inggris sebagai bahasa utama, dengan terjemahan Indonesia yang lengkap. Kunci teks sama di kedua bahasa.
- Tombol memakai kata kerja yang jelas: "Approve push", bukan "OK".
- Konfirmasi menyebutkan akibatnya, misalnya proyek mana yang kehilangan akses.
- Layar kosong menjelaskan langkah berikutnya.

## Akses dan ukuran

- Semua aksi bisa dilakukan dengan keyboard, dan fokus terlihat jelas.
- Status tidak pernah hanya berupa warna.
- Hormati pengaturan sistem `prefers-reduced-motion` dan `prefers-reduced-transparency`.
- Rancangan dasar 1280 x 940 px. Lebar minimal jendela 980 px.
- Aksi hapus yang tidak meminta konfirmasi harus bisa dibatalkan (Undo).
