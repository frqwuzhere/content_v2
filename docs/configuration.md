# Konfigurasi

Semua konfigurasi server berasal dari environment variable. Tidak ada konfigurasi
rahasia yang boleh masuk ke `public/`.

## 1. Environment variable

| Nama | Wajib | Dipakai oleh | Keterangan |
|---|---|---|---|
| `GOOGLE_SHEET_ID` | Ya | `api.mjs` | ID spreadsheet planner (baca/tulis). |
| `GOOGLE_SOCIAL_SHEET_ID` | Ya untuk Dashboard | `lib/social-metrics.mjs` | ID spreadsheet analytics (read-only). |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Ya di Vercel | `lib/google-sheets-client.mjs` | `client_email` service account. |
| `GOOGLE_PRIVATE_KEY` | Ya di Vercel | `lib/google-sheets-client.mjs` | Private key; `\n` literal dinormalisasi menjadi newline. |
| `GOOGLE_APPLICATION_CREDENTIALS` | Hanya lokal | `lib/google-sheets-client.mjs` | Path file JSON di mesin developer. **Jangan** diset di Vercel. |
| `API_TOKEN_SECRET` | Ya | `api.mjs` | Kunci HMAC untuk menandatangani token sesi. |

### Urutan resolusi kredensial

`resolveServiceAccountCredentials()` memakai urutan berikut:

1. `GOOGLE_SERVICE_ACCOUNT_EMAIL` + `GOOGLE_PRIVATE_KEY` (jika keduanya terisi).
2. File pada `GOOGLE_APPLICATION_CREDENTIALS` (jika ada dan valid).
3. `null` → error `Kredensial Google belum tersedia…`

Urutan ini sengaja dibuat agar variabel deployment selalu menang atas path file lokal.
Untuk deployment, isi environment variables melalui project settings Vercel. Jangan
mengunggah file kredensial atau `.env` ke repository.

### Format private key

Vercel menyimpan nilai environment secara aman. Tulis newline private key sebagai `\n`:

```text
-----BEGIN PRIVATE KEY-----\nMIIEv...\n-----END PRIVATE KEY-----\n
```

Kode akan mengubah `\n` literal menjadi newline sungguhan. Jangan menambahkan tanda
kutip di sekitar nilai.

## 2. File konfigurasi di repository

### `vercel.json`

```toml
{
  "version": 2,
  "outputDirectory": "public"
}
```

- Tidak ada build command frontend: folder `public/` disajikan apa adanya.
- Vercel menganggap `api/index.mjs` sebagai Function pada endpoint `/api`.
- `api/index.mjs` mengadaptasi request/response Vercel ke shared handler di
  `netlify/functions/api.mjs`; folder lama tersebut hanya lokasi source handler.
- Untuk mengganti endpoint tanpa mengubah kode, set `window.CP_API_URL` sebelum
  `app.js` dimuat.

### `package.json`

| Script | Fungsi |
|---|---|
| `npm run serve` | `vercel dev` — static server + Functions; memerlukan Vercel CLI global |
| `npm test` | `node --test tests/*.test.mjs` |
| `npm run check` | `node --check` untuk tiga file backend |

Tidak ada script lint, format, typecheck, atau build. Jangan menambahkan langkah build
tanpa persetujuan karena akan mengubah model deployment.

### `.env.example`

Hanya berisi nama variabel dan komentar. Jangan pernah menaruh nilai nyata di sini.

## 3. Konfigurasi sisi browser

| Nama | Default | Keterangan |
|---|---|---|
| `window.CP_API_URL` | `/api` | Override endpoint API. |
| `window.CP_TIMEOUT` | `45000` ms | Batas waktu request; `syncMetrics` menaikkan sementara. |

Keduanya dibaca saat runtime, bukan build time.

### Kunci penyimpanan lokal

| Kunci | Isi |
|---|---|
| `cp2_ok` | Token sesi (localStorage jika "Ingat", sessionStorage jika tidak) |
| `cp2_view` | View terakhir |
| `cp2_acc` | Akun planner terpilih |
| `cp2_cmode` | Mode kalender/list |
| `cp2_prefs` | Preferensi tema, mode, posisi menu |
| `cp2_hash` | Cache hash kode akses |
| `cp2_notes` | Catatan lokal |
| `cp2_cache` | Cache data planner untuk render cepat |

`cp2_ok` dihapus saat pengguna mengunci aplikasi atau sesi berakhir. `cp2_cache` tetap
disimpan agar render berikutnya cepat; cache hanya hilang jika penyimpanan browser
dibersihkan. Catatan: `savePrefs` saat ini hanya mengembalikan `true`; preferensi tidak
disimpan di server, melainkan di perangkat.

## 4. Konfigurasi spreadsheet

### Planner

- Backend memanggil `ensureSheets()` pada hampir setiap action. Fungsi ini **aditif**:
  membuat tab yang belum ada dan menambahkan header yang hilang, tanpa menghapus data.
- Kolom baru harus ditambahkan ke konstanta `SCHEMA` di `api.mjs` agar ikut dibuat dan
  ikut tersimpan.

### Analytics

- Hanya dibaca dengan scope `spreadsheets.readonly`.
- Rentang yang dibaca: `'master'!A:Y` dan `'audience_snapshot'!A:F`.
- Nilai dibaca dengan `valueRenderOption: UNFORMATTED_VALUE` dan
  `dateTimeRenderOption: SERIAL_NUMBER`, sehingga angka tetap numerik dan tanggal
  berupa serial.
- Jika `master` gagal dibaca, seluruh dashboard gagal dengan pesan aman. Jika
  `audience_snapshot` gagal, dashboard tetap tampil dengan warning.

## 5. Tema dan token desain

Tema diatur oleh `applyPrefs()` melalui atribut pada `<html>`:

| Atribut | Nilai |
|---|---|
| `data-theme` | `ocean`, `account`, atau tema lain di `THEMES` |
| `data-mode` | `light` atau `dark` (hasil resolusi `system`) |
| `data-side` | `left` atau `right` |

Token CSS yang dipakai ulang oleh dashboard sosial:

```css
--ac      /* aksen utama */
--bg      /* latar halaman */
--card    /* latar kartu */
--card2   /* latar sekunder */
--line    /* border/grid */
--ink     /* teks utama */
--ink2    /* teks sekunder */
--ink3    /* teks tersier */
--r-lg    /* radius kartu */
--sh      /* shadow kartu */
--fd, --fb /* font display dan body */
```

Aturan: jangan menulis warna latar hard-coded pada komponen baru. Gunakan token di atas
agar mode gelap dan tema akun tetap bekerja.

## 6. Konfigurasi agen AI (opsional)

`opencode.json` mendaftarkan tiga file instruksi untuk asisten AI:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "instructions": [
    "AGENTS.md",
    "agents/rules/content_planner_project_context.md",
    "agents/rules/DASHBOARD_IMPLEMENTATION.md"
  ]
}
```

File tersebut adalah konteks kerja, bukan konfigurasi runtime aplikasi.
