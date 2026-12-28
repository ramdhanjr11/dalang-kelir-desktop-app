# 0002: Catatan peristiwa sebagai sumber data

- **Status:** Diusulkan
- **Tanggal:** 2026-12-28

## Masalah

Serah terima antar akun, pemulihan setelah aplikasi mati, laporan harian, dan sync semuanya butuh riwayat yang bisa dipercaya.

## Pilihan

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| Catatan peristiwa di SQLite | Riwayat lengkap, dan dasar sync sudah tersedia | Perlu membentuk tampilan dari catatan |
| Tabel biasa saja | Lebih sederhana di awal | Riwayat dan sync sulit ditambahkan belakangan |

## Rekomendasi

Catatan peristiwa untuk hal yang penting: pesan, tugas, izin, dan biaya. Pengaturan sederhana tetap boleh memakai tabel biasa, dengan perubahannya ikut dicatat.

## Akibat

Bentuk peristiwa perlu diberi versi, karena peristiwa lama tetap harus bisa dibaca.
