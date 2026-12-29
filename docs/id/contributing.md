# Cara bekerja di repo ini

## Alur singkat

1. Mulai dari issue yang jelas.
2. Buat branch dari `development`.
3. Kerjakan satu tujuan, lalu uji.
4. Buka PR ke `development` dan periksa sendiri isinya.
5. Pemilik repo menyetujui, lalu PR digabung dengan squash dan issue-nya ditutup.
6. Setelah satu tahap selesai, `development` dirilis ke `main` dengan tag versi.

| Branch | Isi | Diubah lewat |
|---|---|---|
| `main` | Hanya versi yang sudah dirilis. Dikunci | PR rilis atau hotfix |
| `development` | Pekerjaan selesai untuk rilis berikutnya. Harus selalu bisa dijalankan | PR dari branch kerja |
| `feat/…`, `fix/…`, `docs/…` | Satu pekerjaan | Commit langsung |

Jalankan ini sekali di setiap clone, supaya Git menolak push langsung ke `main`:

```sh
git config core.hooksPath .githooks
```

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

## Rilis dan versi

Versi mengikuti [Semantic Versioning](https://semver.org/). Setiap tahap (milestone) yang selesai menjadi satu versi minor: tahap 1 adalah `v0.1.0`, tahap 2 adalah `v0.2.0`. Perbaikan di antaranya menaikkan angka terakhir, misalnya `v0.1.1`. Pemilik repo yang menentukan kapan aplikasi siap menjadi `v1.0.0`.

Rilis siap dibuat kalau:

- semua issue di milestone-nya sudah ditutup, dan tidak ada issue `bug` yang terbuka untuk rilis itu
- semua pemeriksaan lolos di `development`
- pemilik repo sudah menyetujui rilisnya

Langkahnya:

1. Naikkan versi di `package.json` lewat PR ke `development`.
2. Buka PR dari `development` ke `main` dengan judul `release: v0.1.0`.
3. Gabungkan dengan **merge commit**, bukan squash, supaya riwayat kedua branch tetap sama.
4. Beri tag beranotasi pada commit itu di `main`, lalu kirim tag-nya:

   ```sh
   git tag -a v0.1.0 -m "v0.1.0"
   git push origin v0.1.0
   ```

5. Buat rilis GitHub dari tag itu, berisi hal yang baru dan yang diperbaiki.

Tag yang sudah terbit tidak pernah dipindah atau dipakai ulang. Kesalahan diperbaiki dengan versi baru.

**Perbaikan mendesak untuk versi yang sudah dirilis:** buat branch `hotfix/…` dari `main`, buka PR ke `main`, beri tag versi patch berikutnya, lalu gabungkan `main` kembali ke `development`.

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
