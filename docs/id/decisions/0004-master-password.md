# 0004: Kata sandi utama untuk kunci yang disimpan

- **Status:** Diterima
- **Tanggal:** 2026-12-29

## Masalah

Di Windows, enkripsi dari sistem operasi tidak melindungi dari program lain milik pengguna yang sama. Perintah yang disetujui pengguna, misalnya `npm test`, menjalankan kode buatan wayang dengan hak akses pengguna. Kode itu bisa membaca kunci yang disimpan.

## Pilihan

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| Kata sandi utama | Berlaku untuk semua proyek, tanpa program tambahan | Diketik tiap kali aplikasi dibuka. Kalau lupa, akun harus disambungkan ulang |
| Perintah berjalan di Docker | Kunci dan semua file lain ikut terlindungi | Docker harus menyala, dan tidak cocok untuk Unity |
| Menerima risikonya | Paling praktis | Kunci bisa terbaca, dan aturan keamanan harus dilonggarkan |

## Keputusan

Pakai kata sandi utama:

- Kunci dienkripsi dengan kunci yang dibuat dari kata sandi, lalu dengan sistem operasi. Kata sandinya tidak pernah disimpan.
- Pengguna membuka kunci sekali tiap kali aplikasi dibuka, dan bisa menguncinya lagi kapan saja.
- Kata sandi minimal 12 karakter, karena file yang disalin bisa ditebak tanpa batas.
- Perintah yang berjalan di Docker bisa ditambahkan nanti sebagai pilihan per proyek.

## Akibat

- Pekerjaan yang memakai akun menunggu sampai kunci dibuka, termasuk yang dijadwalkan.
- Tanpa kata sandi, satu-satunya jalan adalah menghapus kunci yang disimpan lalu menyambungkan akun lagi.
- Selama kunci terbuka, program yang bisa membaca memori program lain masih bisa mengambilnya.
