# Cara bekerja di repo ini

## Alur singkat

1. Mulai dari issue yang jelas.
2. Buat branch dari `main`.
3. Kerjakan satu tujuan, lalu uji.
4. Buka PR dan periksa sendiri isinya.
5. Pemilik repo menyetujui, lalu PR digabung dengan squash.

`main` harus selalu bisa dijalankan. Setelah isi awal repo ini, semua perubahan masuk lewat PR.

## Issue

| Jenis | Dipakai saat |
|---|---|
| **Bug** | Ada yang tidak berjalan semestinya |
| **Task** | Ada fitur atau pekerjaan yang ingin dibuat |
| **Need decision** | Pekerjaan tertahan karena butuh pilihan pemilik repo |

Issue siap dikerjakan kalau tujuan dan kriteria selesainya jelas, serta tidak menunggu keputusan. Pekerjaan yang butuh lebih dari satu PR dipecah menjadi beberapa issue.

Jangan menulis kunci, token, atau data pribadi di issue. Masalah keamanan yang belum diperbaiki dibahas langsung dengan pemilik repo.

## Branch dan commit

- Branch: `feat/daily-report`, `fix/duplicate-email`, `docs/testing-guide`.
- Commit memakai [Conventional Commits](https://www.conventionalcommits.org/) dalam bahasa Inggris, misalnya `feat(board): block tasks with open dependencies`.
- Satu commit berisi satu perubahan yang masuk akal sendiri.

## Pull request

- Satu PR satu tujuan. Usahakan di bawah 400 baris perubahan, tidak termasuk file hasil generate.
- Refactor dipisah dari perubahan perilaku.
- Isi template: apa, kenapa, cara menguji, dan risikonya.
- Perubahan UI menyertakan gambar dalam bahasa Inggris dan Indonesia.
- Pemeriksaan yang belum dijalankan ditulis apa adanya.
- Claude boleh membuka PR, tetapi tidak menggabungkannya tanpa persetujuan.

## Yang diperiksa saat review

1. Apakah kebutuhan di issue terpenuhi?
2. Apakah ada cara yang lebih sederhana?
3. Apakah ada aturan yang ditulis dua kali?
4. Apakah izin dan kredensial tetap aman?
5. Apakah tesnya akan gagal kalau perilakunya rusak?

## Dokumentasi

- Dokumen ada di `docs/en/` dan `docs/id/` dengan nama file dan susunan yang sama. Ubah keduanya dalam satu PR.
- Kalau isinya berbeda, versi Inggris yang berlaku.
- `CLAUDE.md`, `.claude/rules/`, dan template GitHub hanya berbahasa Inggris, supaya aturannya tidak tertulis dua kali.

## Butuh keputusan

Kapan harus berhenti ada di [CLAUDE.md](../../CLAUDE.md#stop-and-ask-for-a-decision). Cara mencatat hasilnya ada di [decisions/README.md](decisions/README.md#cara-mengambil-keputusan).
