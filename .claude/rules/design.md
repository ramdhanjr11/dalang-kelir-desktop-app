---
paths:
  - "src/renderer/**/*.{ts,tsx,css}"
---

# Aturan UI

Baca `DESIGN.md` sebelum mengubah tampilan. Yang paling sering terlewat:

- Pakai komponen yang sudah ada di `src/renderer/components/`. Jangan membuat varian baru di dalam layar.
- Pakai token. Jangan menulis warna, radius, atau blur langsung di komponen.
- Kuning hanya untuk hal yang menunggu keputusan pengguna.
- Status selalu punya teks, tidak hanya warna.
- Semua bisa dipakai dengan keyboard, dan area klik minimal 44 px.
- Periksa tampilan dalam bahasa Inggris dan Indonesia.
