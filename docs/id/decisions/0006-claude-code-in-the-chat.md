# 0006: Claude Code di tempat obrolan

- **Status:** Diterima
- **Tanggal:** 2026-12-29

## Masalah

Sebagian orang lebih suka terminal Claude Code daripada obrolan ([issue 130](https://github.com/ramdhanjr11/dalang-kelir-desktop-app/issues/130)). Izin, batas, dan riwayat aplikasi tidak berlaku otomatis di sana.

## Pilihan

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| Baca dan bicara saja | Kecil, tidak ada yang perlu dilindungi | Kartu dan wayang tidak bisa dipakai dari sana |
| Dengan alat Dalang | Pekerjaannya sama seperti di obrolan, dengan aturan yang sama | Aplikasi harus membuka jalan masuk untuk program lain |
| Semua kemampuan Claude Code | Tidak ada yang perlu dibuat | Izin, catatan, dan batas harian tidak berlaku |

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| Di dalam jendela, di tempat obrolan | Satu jendela, dan Papan tetap di sampingnya | Tiga paket baru |
| Jendela sendiri | Tanpa paket baru | Dua jendela yang sebenarnya satu pekerjaan |

## Keputusan

- Claude Code berjalan di dalam jendela, dengan alat Dalang.
- `node-pty` menjalankannya, `@xterm/xterm` dan `@xterm/addon-fit` menampilkannya. `node-pty` membawa program siap pakai untuk Windows, jadi tidak ada yang dikompilasi, dan skrip pemasangannya dimatikan.
- Aplikasi hanya melayani Claude Code dari komputer ini (`127.0.0.1`), untuk satu proyek, dengan kunci acak yang selalu baru. Kunci itu hanya ada di memori kedua program. Jalan masuknya hilang begitu terminal ditutup.
- Claude Code bertanya ke aplikasi sebelum setiap pesan dan setiap alat. Tanpa jawaban, tidak ada yang diizinkan.
- Alatnya sama dengan Dalang di obrolan: membaca file proyek, serta bekerja dengan Papan dan wayang. Pengaturan komputer atau proyek tidak bisa menambahnya.
- Hanya satu dari kedua tempat yang bisa menulis pada satu waktu.

## Akibat

- Hanya berjalan di Windows, sama seperti installernya.
- Pesan Anda dan jawabannya muncul di obrolan. Teks di antara dua alat dan jawaban yang terpotong tidak muncul.
- Claude Code baru memberi tahu biayanya saat obrolan dilanjutkan di aplikasi. Sebelum itu, percakapan di sana belum masuk batas harian. Wayang yang dimulai dari sana tetap masuk.
- Perintah yang diketik pengguna dengan `!` di Claude Code adalah milik pengguna sendiri. Aplikasi tidak memeriksanya.
- Halaman aplikasi tidak menerima gaya dari skrip, jadi Claude Code memakai 16 warna aplikasi, bukan warnanya sendiri.
