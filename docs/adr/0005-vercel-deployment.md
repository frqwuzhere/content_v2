# ADR-0005: Vercel sebagai target deployment

- **Status:** Accepted
- **Tanggal:** 28 November 2026

## Konteks

Aplikasi sebelumnya menggunakan Netlify Functions. Repository kini menargetkan
deployment pada Vercel tanpa mengganti frontend vanilla, kontrak API, autentikasi,
atau akses Google Sheets. Entrypoint Vercel perlu menerima request dan meneruskan
respons HTTP ke handler aplikasi yang sudah ada.

## Keputusan

- Vercel menjadi platform hosting frontend dan serverless API.
- `public/` menjadi output statis dan `api/index.mjs` menjadi Function pada endpoint
  `/api`.
- Adapter Vercel meneruskan request ke shared handler yang untuk sementara tetap
  berada di `netlify/functions/`; nama direktori menunjukkan lokasi source lama, bukan
  platform deployment.
- Environment variables dan credentials server-side dikonfigurasi di project Vercel.
- Kontrak `{ action, args }`, Bearer token, Google Sheets, serta aturan read-only
  analytics tetap tidak berubah.

## Konsekuensi

- Konfigurasi dan alur development menggunakan Vercel CLI.
- `netlify.toml` tidak lagi digunakan dan dihapus. Kode handler tetap di direktori
  bernama `netlify/` untuk menghindari perpindahan logic yang tidak diperlukan dalam
  tahap ini.
- Endpoint browser adalah `/api`; tidak perlu alias Netlify.
- Deployment production menunggu tes lokal dan preview deployment berhasil.

## Alternatif

- **Tetap menggunakan Netlify:** ditolak karena target deployment yang dipilih adalah
  Vercel.
- **Memindahkan semua handler ke direktori baru:** ditunda agar migrasi platform tidak
  sekaligus mengubah lokasi modul, imports tes, dan banyak dokumen.
