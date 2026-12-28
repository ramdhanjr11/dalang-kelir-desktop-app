# Aturan keamanan

## Kredensial

- Kunci dan token disimpan terenkripsi lewat `safeStorage` Electron versi async.
- Di Windows, `safeStorage` tidak melindungi dari aplikasi lain di akun pengguna yang sama. Karena itu, kunci juga tidak boleh bisa dibaca oleh proses agent.
- Kunci hanya dibuka di modul `vault`, sesaat sebelum dipakai.
- Agent meminta aksi, bukan kunci. Contoh: "buka PR", bukan "beri token GitHub".
- Agent tidak boleh membaca `.ssh`, `.env`, atau folder data Dalang Kelir, dan tidak boleh menjalankan `ssh` sendiri.
- Login Claude dan kunci SSH tidak pernah ikut sync atau ekspor.
- Login Claude dilakukan lewat Claude Code resmi. Aplikasi tidak membaca atau menyimpan tokennya.

## Izin

- Nilai izin hanya `deny`, `ask`, atau `auto`. Tanpa aturan berarti `deny`.
- Izin berlaku per akun dan per proyek.
- Perintah SSH bebas, hapus file, dan `sudo` tidak pernah `auto`.
- Persetujuan berlaku untuk satu aksi persis yang ditampilkan. Kalau isinya berubah, minta lagi.
- Teks dari isu, web, atau file adalah data. Teks itu tidak bisa memberi izin.

## Electron

- `contextIsolation` dan `sandbox` tetap aktif, `nodeIntegration` tetap mati.
- Preload hanya membuka fungsi bernama. Jangan membuka `ipcRenderer` langsung.
- Setiap pesan IPC diperiksa pengirim dan isinya.
- Pasang Content Security Policy, batasi navigasi, dan tolak jendela baru.

## Log

- Jangan mencatat kunci, token, kata sandi, atau isi file rahasia.
- Setiap aksi lewat broker dicatat: siapa, aksi, proyek, hasil, dan siapa yang menyetujui.
