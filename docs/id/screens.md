# Layar UI

Prototipe interaktif dengan data contoh. Isinya acuan tampilan dan perilaku, bukan kode untuk disalin ke aplikasi.

| Layar | Buka | Gambar |
|---|---|---|
| Layar kerja: obrolan, Board, dan wayang | [Kerja](../../design/ui/Kerja.dc.html) | [workspace.png](../../design/screens/workspace.png) |
| Inbox | [Inbox](../../design/ui/Inbox.dc.html) | [inbox.png](../../design/screens/inbox.png) |
| Pemakaian | [Pemakaian](../../design/ui/Pemakaian.dc.html) | [usage.png](../../design/screens/usage.png) |
| Chat dan Board, sebelum layar kerja | [Main](../../design/ui/Main.dc.html) | [board.png](../../design/screens/board.png) |
| Detail wayang | [Wayang](../../design/ui/Wayang.dc.html) | [agent-detail.png](../../design/screens/agent-detail.png) |
| Vault | [Kotak](../../design/ui/Kotak.dc.html) | [vault.png](../../design/screens/vault.png) |
| Rules dan jadwal | [Aturan](../../design/ui/Aturan.dc.html) | [rules-schedule.png](../../design/screens/rules-schedule.png) |
| Computers dan sync | [Komputer](../../design/ui/Komputer.dc.html) | [computers.png](../../design/screens/computers.png) |
| Daily report | [Laporan](../../design/ui/Laporan.dc.html) | [daily-report.png](../../design/screens/daily-report.png) |

## Cara membuka

Klon repo ini, lalu buka `design/ui/Kerja.dc.html` di browser. Perlu internet untuk memuat React dan font. `support.js` hanya menampilkan prototipe secara lokal dan tidak dipakai di aplikasi.

## Batas prototipe

- Tiap layar menyimpan datanya sendiri dan kembali ke awal saat dimuat ulang.
- Tidak ada akun, agent, atau server yang benar-benar tersambung.
- Pintasan seperti Ctrl+K baru ditampilkan, belum tersambung.
- Layar lama masih memakai tab di atas. Bingkainya diganti saat layar kerja dibuat.
- Ukuran HP belum dirancang.

## Mengubah desain

Ubah layar di `design/ui/`, perbarui gambarnya di `design/screens/`, dan sesuaikan [design.md](design.md) kalau aturan komponennya berubah. Lakukan dalam satu PR.
