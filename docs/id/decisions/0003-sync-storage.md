# 0003: Penyimpanan sync

- **Status:** Diterima
- **Tanggal:** 2026-12-28

## Masalah

Data perlu sama di beberapa komputer tanpa membuka kredensial.

## Pilihan

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| Google Drive pengguna | Tanpa server, data di akun sendiri | Ada jeda, dan tidak ada penguncian yang kuat |
| Database cloud | Lebih cepat | Satu layanan tambahan |
| Server sendiri | Kendali penuh | Pembaruan dan cadangan diurus sendiri |

## Keputusan

Mulai dengan Google Drive memakai izin `drive.file`:

- Tiap komputer hanya menulis ke file catatannya sendiri. File SQLite tidak pernah ditaruh di Drive.
- Data dienkripsi sebelum diunggah, dan kunci pembukanya tidak disimpan di Drive.
- API key hanya ikut kalau pengguna menyalakannya. Login Claude dan kunci SSH tidak pernah ikut.
- Penyimpanan lain baru ditambahkan kalau Google Drive ternyata tidak cukup.

## Akibat

Karena Drive tidak punya penguncian yang kuat, satu proyek hanya boleh berjalan di satu komputer, dan perpindahannya mengikuti [alur pindah komputer](../flows.md#6-pindah-komputer).
