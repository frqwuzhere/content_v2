# Architecture Decision Records (ADR)

ADR mencatat keputusan arsitektur yang penting beserta konteks dan konsekuensinya.
Tujuannya agar keputusan tidak “hilang” dan perubahan di masa depan dilakukan dengan
kesadaran penuh.

## Format

Setiap ADR memakai struktur:

- **Status** — Proposed, Accepted, Deprecated, Superseded.
- **Konteks** — masalah dan batasan saat keputusan diambil.
- **Keputusan** — pilihan yang diambil.
- **Konsekuensi** — dampak positif dan negatif.
- **Alternatif** — opsi yang ditolak dan alasannya.

## Daftar

| Nomor | Judul | Status |
|---|---|---|
| [0001](0001-vanilla-js-netlify-functions.md) | Vanilla JS + Netlify Functions, tanpa migrasi framework | Superseded (hosting target) |
| [0002](0002-google-sheets-as-datastore.md) | Google Sheets sebagai penyimpanan utama | Accepted |
| [0003](0003-read-only-social-analytics.md) | Spreadsheet analytics terpisah dan read-only | Accepted |
| [0004](0004-shared-access-code-auth.md) | Autentikasi satu kode akses bersama | Accepted (sementara) |
| [0005](0005-vercel-deployment.md) | Vercel sebagai target deployment | Accepted |

## Menambah ADR

1. Salin nomor berikutnya: `0005-judul-singkat.md`.
2. Isi kelima bagian.
3. Tambahkan baris di tabel ini.
4. Jika mengubah keputusan lama, jangan hapus ADR lama; tandai **Superseded by
   ADR-000X**.
