# 0005: Login Google dan kunci pemulihan untuk sync

- **Status:** Diterima
- **Tanggal:** 2026-12-29

## Masalah

[Keputusan 0003](0003-sync-storage.md) memilih Google Drive. Yang belum ditentukan: bagaimana aplikasi mengakses Drive, dan bagaimana komputer baru mendapat kunci pembuka datanya.

## Pilihan

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| Login di aplikasi, dengan akses Google Cloud milik pengguna | Tanpa program tambahan, dan aplikasi tahu kapan data tersimpan | Perlu disiapkan sekali di Google Cloud |
| Folder Google Drive for desktop | Tidak perlu menyiapkan Google Cloud | Butuh program tambahan, dan aplikasi tidak tahu kapan unggahan selesai |

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| Kunci pemulihan, ditempel sekali | Komputer lain boleh mati, dan berguna juga saat komputer hilang | Siapa pun yang memilikinya dan bisa membuka Drive dapat membaca semuanya |
| Kode pendek dari komputer lain | Lebih mudah diketik | Kedua komputer harus menyala di satu jaringan, dan kunci pemulihan tetap dibutuhkan |

## Keputusan

- Pengguna login ke Google di browser biasa. Aplikasi tidak pernah melihat kata sandinya.
- Aplikasi hanya boleh memakai file yang dibuatnya sendiri (`drive.file`).
- Google juga meminta client secret dari aplikasi. Kode ini tidak ada di repo. Pengguna menempelnya di komputer pertama.
- Kunci pemulihan berisi kunci data dan client secret, jadi komputer baru cukup sekali tempel dan sekali login.
- Kunci pemulihan bisa disalin, tetapi jendela aplikasi tidak pernah menerima atau menampilkannya.
- Mengeluarkan komputer akan membuat kunci baru. Semua komputer lain lalu perlu kunci pemulihan yang baru.

## Akibat

- Sync hanya bekerja selama Kotak terbuka, karena kuncinya disimpan di sana.
- Selama aplikasi Google masih dalam mode pengujian, Google mengakhiri login setelah 7 hari. Batas ini hilang kalau aplikasinya dipublikasikan di Google Cloud.
- Kalau semua komputer dan kunci pemulihan hilang, data di Drive tidak bisa dibuka.
