# 0001: Teknologi dasar

- **Status:** Diterima
- **Tanggal:** 2026-12-28

## Masalah

Aplikasi perlu berjalan di desktop, menjalankan beberapa proses agent, dan menampilkan UI kaca yang konsisten.

## Pilihan

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| Electron + TypeScript | Satu bahasa, Agent SDK bisa dipakai langsung, tampilan sama di semua OS | Ukuran dan memori lebih besar |
| Tauri + Rust | Lebih ringan | Dua bahasa, dan SDK tetap butuh proses Node terpisah |
| .NET (WinUI 3) | Paling menyatu dengan Windows | Hanya Windows, UI dibuat ulang, dan SDK butuh proses terpisah |
| Flutter | Animasi halus, satu UI untuk desktop dan HP | UI dibuat ulang dengan Dart, dan SDK butuh proses terpisah |
| Python + UI web | Agent SDK bisa dipakai langsung | Dua bahasa, dan pemaketan aplikasi desktop lebih sulit |
| Aplikasi web lokal | Paling cepat dibuat | Notifikasi, penyimpanan kunci, dan jadwal lebih terbatas |

## Keputusan

Electron, TypeScript, React, SQLite, dan Claude Agent SDK. Windows menjadi OS pertama. Satu bahasa membuat kode lebih mudah dijaga oleh satu orang bersama Claude.

## Akibat

Pindah dari Electron nanti cukup mahal. Karena itu, aturan bisnis dipisah dari Electron dan SDK lewat adapter.
