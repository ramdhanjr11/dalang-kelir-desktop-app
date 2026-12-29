# Arsitektur

Satu aplikasi desktop dengan modul yang terpisah jelas. Tidak ada microservice dan tidak ada sistem plugin. Teknologinya Electron, TypeScript, React, SQLite, dan Claude Agent SDK, dengan alasan di [keputusan 0001](decisions/0001-stack.md).

## Gambaran besar

```mermaid
flowchart LR
  UI["Renderer: React UI"] -->|IPC bertipe| Main["Main: modul aplikasi"]
  Main --> Log[("SQLite: catatan peristiwa")]
  Main --> Sup["Supervisor"]
  Sup --> W1["Proses wayang 1"]
  Sup --> W2["Proses wayang 2"]
  W1 -->|minta aksi| Broker["Broker aksi"]
  W2 -->|minta aksi| Broker
  Broker --> Vault["Vault: izin dan kunci"]
  Broker --> Ext["GitHub, GitLab, SSH, lainnya"]
```

- **Renderer** hanya menampilkan data dan mengirim perintah. Tidak pernah memegang kunci.
- **Main** memegang aturan bisnis, data, dan izin.
- **Proses wayang** terpisah satu sama lain. Satu yang gagal tidak menghentikan yang lain.
- **Broker** satu-satunya jalan ke layanan luar.

## Susunan folder

```text
src/
  main/
    index.ts          titik masuk dan perakitan modul
    ipc/              penerima perintah dari UI
    platform/         SQLite, safeStorage, notifikasi
    modules/
      projects/       proyek dan pengaturannya
      board/          kartu, status, ketergantungan
      agents/         Dalang, wayang, supervisor
        chat/         obrolan dengan Dalang
        runs/         pengerjaan tugas, batas, serah terima
        tools/        yang boleh diminta wayang, dan cara memeriksanya
        git/          salinan kerja, branch, perubahan
        claude/       adapter untuk Claude, juga di terminal
      vault/          akun, izin, kunci, broker
      rules/          model, batas biaya
      schedules/      kapan tugas dimulai
      issues/         isu dari GitHub dan GitLab
      reports/        laporan harian
      inbox/          yang menunggu Anda di semua proyek
      notices/        notifikasi Windows, dari peristiwa dan inbox
      awake/          menjaga komputer tetap menyala selama ada pekerjaan
      backups/        ekspor dan impor terenkripsi
      sync/           komputer, sync
      moves/          memindahkan proyek ke komputer lain, mengubah dan mengarsipkannya
  preload/            jembatan IPC yang sempit
  renderer/
    app/              kerangka dan navigasi
    screens/          satu folder per layar
    components/       komponen dari design.md
    i18n/             teks Inggris dan Indonesia
    motion/           gerakan halus saat ada perubahan
  shared/             skema, tipe, dan kontrak IPC
tests/
  integration/
  e2e/
tools/                alat build, misalnya Content Security Policy
```

Folder dibuat saat dibutuhkan, bukan semuanya di awal.

## Isi satu modul

| File | Tugas |
|---|---|
| `index.ts` | Satu-satunya pintu untuk modul lain |
| `*.service.ts` | Aturan bisnis |
| `*.store.ts` | Baca dan tulis data |
| `*.adapter.ts` | Sambungan ke layanan luar, kalau ada |
| `*.test.ts` | Tes di sebelah kodenya |

## Arah dependensi

1. `renderer` dan `main` boleh memakai `shared`. `shared` tidak memakai keduanya.
2. `renderer` bicara dengan `main` hanya lewat kontrak IPC di `shared`.
3. Modul memakai modul lain lewat `index.ts`, tanpa lingkaran.
4. Aturan bisnis tidak mengenal Electron atau SDK. Keduanya masuk lewat adapter.

## Data

Setiap perubahan penting ditulis sebagai peristiwa yang hanya bertambah. Tampilan papan, laporan, serah terima, dan sync dibentuk dari catatan yang sama.

| Kolom | Isi |
|---|---|
| `id` | ID unik yang urut waktu |
| `project_id`, `device_id` | Asal peristiwa |
| `type`, `version` | Misalnya `task.moved`, versi 1 |
| `payload` | Data yang sudah diperiksa skema |
| `created_at` | Waktu UTC |

Peristiwa lama tidak diedit. Kunci, token, dan isi file rahasia tidak pernah masuk ke catatan ini. Sebagai pengaman terakhir, format kunci yang dikenal dihapus sebelum peristiwa disimpan.

Kunci ada di file tersendiri, `keys` di folder data. Isinya dienkripsi dengan kata sandi utama, lalu dengan sistem operasi. Lihat [keputusan 0004](decisions/0004-master-password.md).

Peristiwa dari komputer lain hanya ditambahkan, tidak pernah diubah. Kalau tempatnya di antara peristiwa yang lebih awal, setiap tampilan melupakan isinya dan membaca ulang seluruh catatan. Karena itu setiap tampilan butuh `apply` dan `reset`. Saat aplikasi dibuka, catatannya dibaca sekali untuk semuanya.

Peristiwa yang rusak atau berasal dari versi lebih baru dilewati tetapi tetap tersimpan, dan komputer lain tetap menerimanya. Aplikasi memberi tahu saat dibuka. Peristiwa seperti itu mungkin mencabut sesuatu, jadi tampilan izin, akun, jadwal, dan tempat proyek berjalan juga punya `skip`: apa pun yang mungkin terkait tidak diizinkan atau tidak mulai sendiri sampai pengguna memutuskan lagi.

SQLite yang dipakai adalah bawaan Electron (`node:sqlite`), jadi tidak perlu paket tambahan. Dari file yang dilampirkan ke pesan, hanya namanya yang disimpan, bukan isinya. Skema peristiwa ada di `src/shared/events.ts`, dan pembaruan penyimpanan ada di `src/main/platform/migrations.ts`.

## Cara kerja wayang

- Wayang butuh Git, repositori yang punya commit, dan nama untuk commit. Ketiganya dicek sebelum wayang mulai. Untuk folder tanpa repositori, aplikasi bertanya dulu dan bisa membuatkannya, tanpa file rahasia dan `node_modules`. Kalau terputus, tinggal dimulai lagi.
- Tiap tugas punya worktree Git dan branch sendiri, `dalang/<id tugas>`. Worktree ada di folder di sebelah folder data, karena wayang tidak pernah boleh membaca folder data. Worktree diberi tanda sampai Git selesai menaruh semua file di dalamnya. Yang terputus tidak pernah dipakai dan dibuat ulang, karena file yang kurang akan terlihat seperti file yang dihapus.
- Wayang hanya membaca dan mengubah file di dalam worktree-nya. File rahasia dan `.git` tertutup, juga untuk pencarian. Nama-namanya ada di `src/shared/secret-files.ts`. Selain itu harus lewat broker.
- Pekerjaan yang selesai di-commit ke branch tugasnya. Tidak ada yang di-push. Pengguna yang menambahkannya ke proyek, seperti dijelaskan di [flows.md](flows.md). Ini butuh Git 2.38 atau lebih baru.
- Hook Git dimatikan untuk perintah dari aplikasi, karena hook itu bisa saja ditulis wayang.
- Jeda mengakhiri prosesnya. File dan sesinya tetap ada, jadi wayang bisa melanjutkan nanti.
- Setelah crash, tugas yang berjalan kembali ke Todo. Tugas itu baru berjalan lagi kalau ada yang memulainya.

## Sambungan ke AI

Semua AI dipakai lewat satu antarmuka `AgentProvider`: mulai, lanjutkan, kirim pesan, hentikan, dan terima peristiwa. Claude menjadi adapter pertama. Adapter AI lain baru dibuat saat dibutuhkan.

[Dokumentasi Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) melarang aplikasi pihak ketiga menawarkan login claude.ai tanpa persetujuan. Kalau aplikasi ini nanti dibagikan ke orang lain, mereka harus memakai API key.
