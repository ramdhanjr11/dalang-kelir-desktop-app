# Layar UI

Prototipe interaktif dengan data contoh. Isinya acuan tampilan dan perilaku, bukan kode untuk disalin ke aplikasi.

| Layar | Buka | Gambar |
|---|---|---|
| Chat dan Board | [Main](ui/Main.dc.html) | [board.png](screens/board.png) |
| Detail wayang | [Wayang](ui/Wayang.dc.html) | [agent-detail.png](screens/agent-detail.png) |
| Vault | [Kotak](ui/Kotak.dc.html) | [vault.png](screens/vault.png) |
| Rules dan jadwal | [Aturan](ui/Aturan.dc.html) | [rules-schedule.png](screens/rules-schedule.png) |
| Computers dan sync | [Komputer](ui/Komputer.dc.html) | [computers.png](screens/computers.png) |
| Daily report | [Laporan](ui/Laporan.dc.html) | [daily-report.png](screens/daily-report.png) |

## Cara membuka

Klon repo ini, lalu buka `design/ui/Main.dc.html` di browser. Perlu internet untuk memuat React dan font. `support.js` hanya menampilkan prototipe secara lokal dan tidak dipakai di aplikasi.

## Batas prototipe

- Tiap layar menyimpan datanya sendiri dan kembali ke awal saat dimuat ulang.
- Tidak ada akun, agent, atau server yang benar-benar tersambung.
- Ukuran HP belum dirancang.

## Mengubah desain

Ubah layar di `ui/`, perbarui gambarnya di `screens/`, dan sesuaikan `DESIGN.md` kalau aturan komponennya berubah. Lakukan dalam satu PR.
