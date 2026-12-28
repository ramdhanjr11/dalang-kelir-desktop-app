---
paths:
  - "src/**/*.{ts,tsx,css}"
  - "tests/**/*.{ts,tsx}"
---

# Aturan kode

## Batas ukuran

| Hal | Maksimal |
|---|---|
| File kode | 200 baris, tanpa baris kosong dan komentar |
| Fungsi biasa | 40 baris |
| Komponen React | 100 baris |
| Parameter fungsi | 3, lebih dari itu pakai satu objek |
| Tingkat `if`/`for` bertumpuk | 3 |

Kalau batas terlewati, pecah menurut tanggung jawab. Jangan memecah asal potong, misalnya `utils2.ts`. File hasil generate, migrasi, dan layar contoh di `design/` tidak dihitung.

Batas ini dipasang di ESLint bersama kode pertama: `max-lines`, `max-lines-per-function`, `max-params`, dan `max-depth`.

## KISS

- Tulis untuk kebutuhan hari ini. Jangan membuat opsi, lapisan, atau pola yang belum dipakai.
- Fungsi biasa lebih baik daripada class kalau tidak ada state.
- Keluar lebih awal (`return`) daripada `if` bertumpuk.
- Pakai fitur bawaan platform sebelum menambah paket.

## DRY

- **Pengetahuan** hanya ada di satu tempat sejak awal: aturan bisnis, skema data, konstanta, token desain, dan teks UI.
- **Bentuk kode yang mirip** boleh berulang dua kali. Satukan pada kemunculan ketiga, dan hanya kalau alasannya berubah bersama.
- Abstraksi yang salah lebih mahal daripada sedikit pengulangan.

## TypeScript

- Mode `strict`. Tanpa `any`; pakai `unknown` lalu periksa.
- Data dari luar (IPC, API, file, database) diperiksa dengan skema di batas masuk.
- Tipe diturunkan dari skema, bukan ditulis dua kali.
- Status memakai union, misalnya `'todo' | 'running'`, bukan beberapa boolean.

## Susunan dan nama

- Ikuti arah dependensi di `docs/architecture.md`. Modul lain hanya diimpor lewat `index.ts`-nya.
- Nama file `kebab-case.ts`, komponen `PascalCase.tsx`, fungsi diawali kata kerja.
- Hindari nama tanpa arti: `utils`, `helpers`, `data`, `manager`.
- Komentar menjelaskan alasan, bukan mengulang isi kode.

## Error

- Jangan menelan error. Tangani, atau teruskan dengan konteks.
- Pesan untuk pengguna menjelaskan apa yang terjadi dan apa yang bisa dilakukan.
- Operasi yang bisa lama punya batas waktu dan bisa dibatalkan.
