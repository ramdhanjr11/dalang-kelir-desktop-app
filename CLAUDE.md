# Aturan untuk Claude

Dalang Kelir adalah aplikasi desktop pribadi yang mengatur banyak AI agent. Jawab pengguna dalam bahasa Indonesia. Tulis kode, nama branch, dan commit dalam bahasa Inggris.

## Selalu berlaku

1. **Sederhana dulu.** Pilih solusi paling kecil yang memenuhi kebutuhan sekarang.
2. **Satu sumber kebenaran.** Cari kode, token, atau aturan yang sudah ada sebelum membuat baru.
3. **File pendek.** Maksimal 200 baris per file kode. Rinciannya di `.claude/rules/code.md`.
4. **Kredensial tidak pernah bocor.** Jangan menaruh kunci atau token di kode, log, prompt agent, tes, atau repo.
5. **Aksi sensitif lewat broker.** Agent tidak menjalankan push, SSH, hapus, atau deploy secara langsung.
6. **Dua bahasa.** Teks UI ditulis dalam Inggris dan Indonesia pada perubahan yang sama.
7. **Jujur soal hasil.** Laporkan tes yang gagal atau belum dijalankan apa adanya.

## Baca sebelum bekerja

| Pekerjaan | Baca dulu |
|---|---|
| Mengubah susunan atau modul | `docs/architecture.md` |
| Mengubah alur tugas, izin, atau sync | `docs/flows.md` |
| Mengubah UI | `DESIGN.md` dan layar terkait di `design/` |
| Menulis tes | `docs/testing.md` |
| Membuat branch, PR, atau issue | `CONTRIBUTING.md` |

Aturan di `.claude/rules/` dimuat otomatis saat file terkait dibuka.

## Berhenti dan minta keputusan

Buka issue `Need decision`, atau tanyakan langsung, sebelum:

- menambah dependensi, layanan berbayar, atau bahasa pemrograman baru;
- mengubah bentuk data yang sudah tersimpan;
- melonggarkan izin, enkripsi, atau aturan di repo ini;
- menghapus fitur atau data;
- memilih arah yang sulit dibatalkan dan belum ada di `docs/decisions/README.md`.

Sertakan pilihan, akibatnya, dan satu rekomendasi. Bagian lain yang tidak bergantung pada keputusan itu boleh dilanjutkan.

## Selesai berarti

- Kebutuhan di issue terpenuhi dan tidak ada perubahan di luar itu.
- Pemeriksaan di `docs/testing.md` lolos.
- Dokumen yang isinya berubah ikut diperbarui.
