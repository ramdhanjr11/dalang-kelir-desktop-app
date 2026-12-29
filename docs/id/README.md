# Dalang Kelir Desktop App

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../images/logo-dark.png">
  <img src="../images/logo-light.png" alt="Logo Dalang Kelir" width="430">
</picture>

[English](../../README.md)

Aplikasi desktop pribadi untuk bekerja dengan banyak AI agent, cukup dengan bicara ke satu agent. Anda memberi arahan ke **Dalang**, si orchestrator. Dalang membagi tugas ke agent lain dan kembali saat butuh keputusan Anda.

Dalam pertunjukan wayang, *dalang* menjalankan seluruh cerita, dan *kelir* adalah layar tempat semuanya terlihat.

> **Status: awal pengembangan.** Proyek, obrolan, Papan, agent, persetujuan, aturan, jadwal, laporan harian, cadangan terenkripsi, layar kerja dengan Inbox dan Pemakaian, Vault dengan GitHub, GitLab, server lewat SSH, dan layanan lain, isu dari GitHub dan GitLab, sync lewat Google Drive, serta memindahkan proyek ke komputer lain sudah berjalan di aplikasi. Yang lain sedang dibuat [tahap demi tahap](https://github.com/ramdhanjr11/dalang-kelir-desktop-app/milestones). Gambarnya menunjukkan rancangan, jadi tampilan aplikasi masih bisa berbeda.

![Layar kerja dengan proyek di kiri, obrolan di tengah, dan Papan di kanan](../images/workspace.png)

## Fitur

### Layar kerja
- Proyek dan agent di kiri, obrolan di tengah, dan pekerjaan di kanan. Panel kanan bisa ditutup supaya layarnya tenang.
- Jawaban muncul selagi ditulis, lengkap dengan tabel dan kode, dan bisa dihentikan.
- Lihat apa saja yang dilakukan Dalang untuk satu jawaban dalam satu baris yang bisa dibuka.
- Setujui, minta perbaikan, atau tolak aksi langsung di obrolan, dengan perintah persisnya.
- Cari proyek, layar, dan aksi dari satu kolom dengan Ctrl+K.

### Inbox
- Semua pertanyaan, izin, dan ide dari seluruh proyek dalam satu daftar.
- Jawab dengan satu klik atau dengan kalimat sendiri.

![Inbox berisi pertanyaan agent dan ide](../images/inbox.png)

### Satu obrolan per proyek
- Tiap proyek punya Dalang, obrolan, papan, memori, dan izin sendiri.
- Tulis bebas, misalnya "checkout error di HP, tambah filter harga", lalu Dalang mengubahnya menjadi kartu.
- Ganti akun atau model tanpa kehilangan konteks pekerjaan.
- Proyek yang butuh Anda tampil lebih dulu, dan sisanya bisa dicari.

### Papan
- Isu, todo, dan pekerjaan berjalan. Yang menunggu Anda selalu di atas.
- Isu berasal dari GitHub, GitLab, Anda, atau agent sendiri.
- Satu tugas bisa menunggu tugas lain selesai.

![Papan berisi isu, todo, dan pekerjaan berjalan](../images/board.png)

### Detail agent
- Langkah, perubahan kode, log, biaya, dan akun yang diizinkan untuk tiap agent.
- Tambahkan hasil kerja ke proyek dengan satu tombol, setelah Anda melihat perubahannya.
- Jeda satu agent, atau hentikan semuanya sekaligus.
- Buka folder tugas di terminal untuk mengerjakannya sendiri.

![Detail agent dengan langkahnya, di samping obrolan](../images/agent.png)

### Vault
- Sambungkan GitHub, GitLab, Bitbucket, Unity, Google, hosting, database, server SSH, dan layanan lain.
- Atur tiap aksi menjadi Deny, Ask, atau Auto, terpisah untuk setiap proyek.
- Agent meminta aksi dan tidak pernah melihat kuncinya.
- Untuk SSH, Anda melihat perintah persisnya sebelum menyetujui. Perintah bebas, hapus, dan sudo tidak pernah berjalan otomatis.

![Izin satu proyek](../images/permissions.png)

### Aturan dan jadwal
- Pilih model dan batas biaya untuk tiap agent.
- Batasi jumlah agent yang berjalan bersamaan, dan tentukan apa yang boleh dilakukan Dalang sendiri.
- Jadwalkan tugas sekali, berulang, atau setelah tugas lain.

![Aturan agent, batas, dan keputusan](../images/rules.png)

### Laporan harian
- Garis besar pekerjaan semua proyek dalam satu hari: selesai, berjalan, menunggu, dan berikutnya.
- Minta Dalang menulis teks lengkap per proyek, hanya dari data yang tersimpan. Ubah dulu sebelum dipakai.
- Keluarkan baris yang tidak perlu, tambahkan pekerjaan Anda sendiri, lalu salin sebagai teks biasa.

![Laporan harian per proyek](../images/report.png)

### Pemakaian
- Biaya dan tugas selesai per hari, di samping batas harian Anda.
- Bandingkan proyek, atau baca tiap grafik sebagai tabel.

![Pemakaian dengan biaya dan tugas selesai per hari](../images/usage.png)

### Beberapa komputer
- Sync lewat Google Drive Anda sendiri. Data dienkripsi sebelum keluar dari komputer.
- Wayang sebuah proyek berjalan di satu komputer. Ikuti obrolan dan Papannya dari komputer lain, serta tambah, urutkan, atau setujui tugas di sana.
- Pindahkan proyek dalam dua langkah. Pekerjaan wayang yang belum selesai di-push dulu, lalu dilanjutkan dari situ.
- Bisa dipakai offline. Perubahan digabungkan nanti, dan Anda melihat apa yang diubah di dua komputer sekaligus.
- Ekspor cadangan terenkripsi. API key tidak ikut kecuali Anda menyertakannya.

![Menghubungkan komputer lewat Google Drive](../images/computers.png)

### Di semua layar
- Bahasa Inggris sebagai bahasa utama, dan bahasa Indonesia satu klik jauhnya.
- Satu sistem desain kaca buatan sendiri, dijelaskan di [design.md](design.md).

## Menjalankan aplikasi

Anda butuh [Node.js](https://nodejs.org) 24 atau lebih baru.

```sh
npm install
npm run dev
```

Saat pertama dijalankan, Electron diunduh dulu, jadi butuh waktu lebih lama. Perintah lainnya ada di [Cara menguji](testing.md).

### Pasang di Windows

```sh
npm run build:installer
```

Buka `dist/Dalang-Kelir-Setup-<versi>.exe`. Aplikasi terpasang untuk akun Windows Anda saja, tanpa hak administrator, dan butuh sekitar satu menit. Versi yang lebih baru dipasang dengan cara yang sama. Data Anda tetap ada, juga saat aplikasinya dihapus.

Installer ini tidak bertanda tangan digital, jadi Windows bisa memperingatkan soal penerbit yang tidak dikenal. Buka hanya yang Anda buat sendiri. Aplikasi yang terpasang dan `npm run dev` memakai data yang sama dan tidak bisa dibuka bersamaan.

## Mencoba prototipe UI

Klon repo ini, lalu buka [design/ui/Kerja.dc.html](../../design/ui/Kerja.dc.html) di browser. Semua layar saling terhubung dan memakai data contoh. Perlu internet untuk memuat React dan font.

## Dokumentasi

| Topik | File |
|---|---|
| Sistem desain dan komponen | [design.md](design.md) |
| Semua layar UI | [screens.md](screens.md) |
| Arsitektur | [architecture.md](architecture.md) |
| Alur kerja aplikasi | [flows.md](flows.md) |
| Cara menguji | [testing.md](testing.md) |
| Branch, PR, dan issue | [contributing.md](contributing.md) |
| Keputusan, yang sudah dan belum diambil | [decisions/README.md](decisions/README.md) |

Aturan untuk Claude hanya tersedia dalam bahasa Inggris: [CLAUDE.md](../../CLAUDE.md), [kode](../../.claude/rules/code.md), [desain](../../.claude/rules/design.md), [keamanan](../../.claude/rules/security.md), dan [tes](../../.claude/rules/testing.md).

## Istilah

| Istilah | Arti | Di UI bahasa Inggris |
|---|---|---|
| Dalang | Orchestrator, satu per proyek | Dalang |
| Wayang | Agent pekerja | Agent |
| Papan | Daftar isu dan tugas satu proyek | Board |
| Kotak | Tempat akun dan izinnya | Vault |

## Urutan pengerjaan

1. Satu proyek: obrolan, papan, dua agent, dan persetujuan aksi.
2. Banyak proyek, aturan per agent, dan laporan harian.
3. Vault: GitHub dulu, lalu GitLab, SSH, dan layanan lain.
4. Jadwal, isu dari GitHub dan GitLab, dan cadangan terenkripsi.
5. Sync antar komputer.
6. Layar kerja baru: obrolan, Inbox, dan pemakaian.
