---
paths:
  - "tests/**"
  - "src/**/*.test.{ts,tsx}"
---

# Aturan tes

Cara menjalankan dan jenis tes ada di `docs/testing.md`.

- Uji perilaku yang terlihat, bukan isi di dalam fungsi.
- Perbaikan bug dimulai dari tes yang gagal.
- Tes tidak boleh memanggil AI, GitHub, SSH, atau Drive sungguhan. Pakai adapter palsu.
- Jangan memakai kunci asli atau data pribadi sebagai contoh.
- Jangan melewati, menghapus, atau melonggarkan tes supaya lolos.
