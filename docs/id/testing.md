# Cara menguji

## Perintah

| Perintah | Memeriksa |
|---|---|
| `npm run docker:check` | Format, lint, tipe, serta tes unit dan integrasi, di Docker |
| `npm run docker:build` | Apakah aplikasi bisa di-build di lingkungan bersih. Hasilnya tidak disimpan |
| `npm run check` | Sama dengan `docker:check`, langsung di komputer Anda |
| `npm run test` | Tes unit dan integrasi |
| `npm run test:e2e` | Alur utama di aplikasi yang berjalan |
| `npm run build:installer` | Installer Windows bisa dibuat. Hasilnya ada di `dist/` |
| `npm run format` | Tidak memeriksa, tetapi merapikan format |

`npm run docker:check` wajib lolos sebelum PR dibuka. Repo ini tidak memakai CI, jadi jalankan di komputer Anda, dengan Docker Desktop terbuka, dan tulis hasilnya di PR. `test:e2e` membuka jendela sungguhan, jadi berjalan di Windows dan bukan di Docker. Jalankan saat mengubah jendela, pelindungnya, atau alur utama.

## Jenis tes

| Jenis | Alat | Dipakai untuk |
|---|---|---|
| Unit | Vitest | Aturan bisnis: status tugas, izin, jadwal, laporan |
| Integrasi | Vitest | Data dengan SQLite sementara, broker, dan IPC |
| Komponen | Testing Library | Perilaku komponen, keyboard, dan dua bahasa |
| E2E | Playwright | Sedikit saja, hanya alur di bawah |

Uji di tingkat paling rendah yang bisa menangkap masalahnya. Layanan luar diganti adapter palsu, jadi tes tidak memakai kunci dan tidak menimbulkan biaya.

## Alur yang wajib punya E2E

1. Tulis pesan, kartu muncul, lalu tugas berjalan sampai selesai.
2. Aksi `ask` menunggu, dan tidak terjadi apa-apa sebelum disetujui.
3. Aksi `deny` ditolak dan tercatat.
4. Proyek A tidak bisa memakai akun yang hanya diizinkan di proyek B.
5. Aplikasi ditutup paksa, dibuka lagi, dan tugas tidak hilang atau berjalan dua kali.
6. "Stop all" menghentikan semua wayang.

## Pemeriksaan UI

- [ ] Bahasa Inggris dan Indonesia tidak terpotong
- [ ] Ukuran 1280 x 940 dan 980 x 700
- [ ] Bisa dipakai dengan keyboard saja, fokus terlihat
- [ ] Keadaan kosong, memuat, dan error sudah ada
- [ ] Sesuai [design.md](design.md) dan [layar UI](screens.md)

## Kalau tes gagal

Cari penyebabnya sebelum mengulang. Tes yang kadang gagal dianggap bug: buat issue, perbaiki, dan jangan sekadar dijalankan ulang.
