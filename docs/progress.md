# Progres Pengembangan

Dokumen ini merangkum **perubahan signifikan** beserta timeline-nya. Sumber data:

- `git log` pada branch `main` (13 commit, 12–18 November 2026, tanpa tag/release).
- Working tree per **22 November 2026** (pekerjaan yang belum di-commit).
- Tidak ada commit yang dihapus dari ringkasan ini; commit kecil digabung per milestone.

> Konvensi tanggal: tanggal commit dalam zona waktu author (WIB). Karena repository
> belum memiliki tag, “rilis” di sini berarti kondisi `main` pada commit tersebut.

## 1. Status ringkas

| Area | Status | Keterangan |
|---|---|---|
| Planner konten (kalender, list, campaign, ide, resource, akun) | Selesai | CRUD via Netlify Function + Google Sheets |
| Autentikasi kode akses | Selesai (sementara) | Satu kode bersama, token 30 hari |
| Dashboard media sosial (P0) | Selesai | KPI, tren, platform, jenis konten, interaksi, konten teratas, audience |
| Audience snapshot | Selesai | Snapshot aktual, deteksi stale, growth butuh 2 observasi |
| Hardening kredensial deployment | Selesai | Env menang atas file lokal, error tersanitasi |
| Konten Website + SEO | **Dalam pengerjaan** | Ada di working tree, belum di-commit |
| Dokumentasi teknis | **Selesai, belum di-commit** | Folder `docs/` |
| CI, lint, E2E | Belum ada | Hanya `node --check` dan unit test |
| Auth per pengguna, rate limit | Belum ada | Tercatat sebagai gap di `security.md` |

## 2. Timeline milestone

| Tanggal | Commit | Milestone | Dampak utama |
|---|---|---|---|
| 12 Nov 2026 | `c460515`, `cf7e5a2` | Fondasi aplikasi planner | Frontend vanilla, Netlify Function, Google Sheets, skema awal |
| 12 Nov 2026 | `d3cd400`, `982702e`, `79daf05` | Pengerasan `.gitignore` | File sensitif/contoh keluar dari tracking |
| 13 Nov 2026 | `fe6486e` | Aset platform + perbaikan layout | Ikon IG/FB/TikTok/YouTube, penyesuaian CSS dan header |
| 15 Nov 2026 | `e3236fc` | **Dashboard sosial MVP + modularisasi frontend** | `app.js` dipecah menjadi 7 file, dashboard ECharts, agregasi metrik, tes pertama |
| 15 Nov 2026 | `1d4071d` → `cfc2a34` | Refactor backend modular, lalu dikembalikan | Modul `planner-store`/`session-auth`/`dispatch-action` tidak ada di HEAD |
| 15 Nov 2026 | `9b4d245`, `92b10fc` | Pembersihan nilai konfigurasi | Hard-coded spreadsheet ID dihapus dari kode dan contoh env |
| 15 Nov 2026 | `6f3cdb5` | **Perbaikan kredensial Netlify** | Login kembali berfungsi di deployment, error tidak membocorkan detail |
| 18 Nov 2026 | `ed05d97` | Durasi konten + perbaikan keterbacaan UI | Kolom durasi di konten teratas, penyederhanaan beberapa tampilan |
| 22 Nov 2026 | *(belum commit)* | Dokumentasi + konten Website/SEO | `docs/`, platform Website, 6 kolom SEO, perbaikan favicon |

## 3. Detail milestone

### 3.1 Fondasi aplikasi planner — 12 November 2026

Commit `cf7e5a2` memasukkan 14 file dengan ±17.600 baris penambahan (sebagian besar
berupa `package-lock.json`):

- `public/index.html`, `public/css/styles.css`, `public/js/app.js` (monolit awal).
- `netlify/functions/api.mjs` (207 baris) dengan autentikasi kode akses dan CRUD
  planner.
- `netlify.toml`, `package.json`, `package-lock.json`.
- Referensi lama: `Kode.js` (Apps Script) dan workbook contoh.

Commit berikutnya (`d3cd400`, `982702e`, `79daf05`) mengeluarkan `Kode.js`, folder
`example/`, dan `.env.example` dari tracking, lalu menambah pola `.gitignore`.

**Dampak:** repository hanya berisi kode runtime; file contoh dan sensitif tidak ikut
ter-deploy.

### 3.2 Aset platform dan layout — 13 November 2026

Commit `fe6486e`:

- Menambahkan ikon Instagram, Facebook, TikTok, YouTube di `assets/img/` dan
  `public/assets/img/`.
- `styles.css` +256 baris dan `app.js` +108 baris untuk penyesuaian layout.
- `index.html` diperbarui untuk memuat aset tersebut.

**Dampak:** identitas visual platform muncul di UI dan menjadi dasar tampilan dashboard
berikutnya.

### 3.3 Dashboard sosial MVP + modularisasi frontend — 15 November 2026

Commit `e3236fc` adalah perubahan terbesar: 26 file, +6.490 / −1.360 baris.

**Frontend**

- `app.js` dipecah menjadi `app-content.js`, `app-home.js`, `app-sections.js`,
  `app-forms.js`, `app-actions.js`, dan `app-bootstrap.js`.
- `social-dashboard.js` (743 baris) dan `social-dashboard.css` ditambahkan.
- ECharts dan Lucide di-vendor di `public/vendor/` beserta file lisensi.

**Backend**

- `api.mjs` diperluas (+458 baris) untuk action dashboard.
- `lib/social-metrics.mjs` (707 baris) menangani normalisasi, validasi, agregasi, dan
  pembacaan read-only.
- `tests/social-metrics.test.mjs` (148 baris) menjadi tes otomatis pertama.

**Dokumentasi & konteks**

- `AGENTS.md`, `agents/rules/DASHBOARD_IMPLEMENTATION.md`, dan submodule
  `references/modern-web-guidance`.

**Dampak:** menu Dashboard terisi data nyata; frontend menjadi lebih mudah dirawat
karena terpisah per fitur; metrik memiliki aturan agregasi yang dapat diuji.

### 3.4 Refactor backend modular yang kemudian dikembalikan — 15 November 2026

Commit `1d4071d` memperkenalkan struktur modular:

- `lib/dispatch-action.mjs`, `lib/planner-store.mjs`, `lib/session-auth.mjs`.
- `public/js/api-client.js` dan `scripts/check-syntax.mjs`.
- Empat file tes tambahan (`browser-script-order`, `dispatch-action`,
  `planner-store`, `session-auth`).

Commit `cfc2a34` (“remove some cred”) menghapus modul-modul tersebut dan mengembalikan
logika ke `api.mjs`. Commit `9b4d245` dan `92b10fc` menghapus sisa nilai konfigurasi
yang sebelumnya di-hard-code.

**Dampak:** struktur modular tersebut **tidak ada di HEAD**. Backend saat ini kembali
monolitik (`api.mjs`), dan hanya tes metrik + kredensial yang tersisa. Riwayat ini
penting agar tidak mengira modul tersebut masih tersedia.

### 3.5 Perbaikan kredensial untuk Netlify — 15 November 2026

Commit `6f3cdb5`:

- `GOOGLE_SERVICE_ACCOUNT_EMAIL` + `GOOGLE_PRIVATE_KEY` diprioritaskan di atas
  `GOOGLE_APPLICATION_CREDENTIALS`.
- Private key dengan `\n` literal dinormalisasi.
- File kredensial lokal yang tidak terbaca tidak lagi menggagalkan request.
- Pesan error dipisahkan menjadi pesan publik yang aman.
- Enam tes baru di `tests/google-sheets-client.test.mjs`.

**Dampak:** login dan seluruh request tidak lagi gagal di Netlify hanya karena path
file lokal tidak ada. Ini juga alasan urutan resolusi kredensial didokumentasikan di
`configuration.md`.

### 3.6 Durasi konten dan keterbacaan UI — 18 November 2026

Commit `ed05d97`:

- `duration_seconds` diteruskan ke data dashboard dan ditampilkan pada tabel **Konten
  teratas**.
- Penyesuaian `styles.css`, `social-dashboard.css`, `app-home.js`, `app-sections.js`,
  `app-forms.js`, dan `index.html` untuk mengurangi kepadatan tampilan.
- Satu baris agregasi ditambahkan, plus tes durasi (0 vs kosong).

**Dampak:** tabel peringkat lebih informatif; beberapa elemen UI yang sebelumnya padat
disederhanakan.

### 3.7 Dokumentasi dan pekerjaan yang belum dirilis — 22 November 2026

Belum ada commit. Isi working tree:

**Dokumentasi**

- Folder `docs/` (19 file): arsitektur, setup, konfigurasi, API, data model, frontend,
  backend, testing, deployment, security, troubleshooting, contributing, dan 4 ADR.
- `README.md` ditambah indeks dokumentasi.

**Fitur konten Website + SEO**

- Platform `Website` menggantikan `LinkedIn` pada daftar pilihan; `LinkedIn` tetap
  dikenali sebagai label legacy agar data lama tampil.
- Format baru `Artikel`.
- Enam kolom baru di `Contents`: `SEOTitle`, `MetaDescription`, `Slug`,
  `PrimaryKeyword`, `SecondaryKeywords`, `ImageAlt`.
- Field SEO hanya tampil saat platform = Website (`contentPlatformChange()`).
- Kolom SEO ikut masuk ke pencarian dan ekspor CSV.
- `ensureSheets()` sekarang memperluas jumlah kolom sheet sebelum menambah header baru
  (sebelumnya berisiko gagal jika grid kolom penuh).
- Tombol **Konten baru** dipindah dari header ke toolbar halaman Konten.
- Favicon diperbaiki (`/assets/img/logo.png?v=2` + `apple-touch-icon`), dan
  `public/assets/img/logo.png` ditambahkan (masih untracked).

**Dampak:** aplikasi siap menangani konten artikel website dengan metadata SEO tanpa
mengganggu platform sosial yang sudah ada. Perubahan ini **belum diuji di browser dalam
sesi dokumentasi** dan belum di-commit.

## 4. Metrik repository (per 22 November 2026)

| Ukuran | Nilai |
|---|---|
| Commit di `main` | 13 |
| Rentang pengembangan | 12–18 November 2026 (4 hari dengan commit) |
| File JavaScript browser | 8 file, ±4.400 baris |
| File CSS | 2 file, ±1.260 baris |
| Backend (`.mjs`) | 3 file, ±1.200 baris |
| Tes | 2 file, 215 baris, 12 tes |
| Dokumentasi | 19 file di `docs/` |
| Tag/release | Tidak ada |

## 5. Catatan riwayat Git

Hal-hal yang perlu diketahui saat membaca riwayat:

1. **Tiga commit berjudul “first commit”** (`c460515`, `cf7e5a2`, `1d4071d`). Judul
   tidak mencerminkan isi; gunakan `git show --stat <hash>`.
2. **Refactor modular dibatalkan.** Modul `planner-store`, `session-auth`, dan
   `dispatch-action` hanya ada di commit `1d4071d`, tidak di HEAD.
3. **Nilai konfigurasi pernah di-hard-code** lalu dihapus (`cfc2a34`, `9b4d245`,
   `92b10fc`). Nilai tersebut masih tersimpan di riwayat Git. Jika repository pernah
   atau akan dibuat publik, tinjau riwayat dan rotasi kredensial terkait.
4. **Tidak ada tag.** Untuk menandai rilis, gunakan tag anotasi, misalnya
   `git tag -a v1.0.0 -m "Dashboard MVP"`.
5. **Riwayat tidak memakai Conventional Commits** secara konsisten. Untuk commit
   berikutnya, ikuti `contributing.md`.

## 6. Rencana berikutnya (prioritas)

| Prioritas | Item | Alasan |
|---|---|---|
| P0 | Commit pekerjaan Website/SEO dan `docs/` | Saat ini hanya ada di working tree, berisiko hilang |
| P0 | Uji manual fitur SEO di browser | Belum diverifikasi |
| P1 | Tambah CI: `npm ci`, `npm run check`, `npm test` | Mencegah regresi |
| P1 | Tes untuk handler API, token, dan XSS | Gap keamanan yang belum tercakup |
| P1 | Rate limit pada `authenticate` | Pembatasan saat ini hanya di klien |
| P2 | Putuskan nasib `exportToSheet`/`syncMetrics` | UI masih memanggil action yang selalu error |
| P2 | Hapus `AccessHash` dari payload `getAllData` | Mengurangi risiko brute force offline |
| P3 | Auth per pengguna | Lihat ADR-0004 |
| P3 | Tag rilis dan changelog per versi | Memudahkan rollback dan komunikasi |

## 7. Cara memperbarui dokumen ini

1. Setelah merge perubahan signifikan, tambahkan satu baris di **Timeline**.
2. Tambahkan detail hanya jika perubahan memengaruhi arsitektur, data, keamanan, atau
   alur pengguna.
3. Pindahkan item dari **Rencana berikutnya** ke timeline saat selesai.
4. Jangan menyalin seluruh `git log`; cukup perubahan yang bermakna.
