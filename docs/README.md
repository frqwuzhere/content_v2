# Dokumentasi Dashboard Markom

Dokumentasi teknis untuk aplikasi **Content Planner / Dashboard Markom**. Dokumen ini
ditujukan untuk developer yang akan merawat, men-deploy, atau menambah fitur pada
aplikasi ini.

> **Status:** dokumentasi ini menggambarkan kondisi repository pada commit `ed05d97`
> ditambah perubahan working tree per **22 November 2026**. Jika kode berubah,
> perbarui dokumen yang relevan pada pull request yang sama.

## Cara membaca dokumentasi

| Jika Anda ingin… | Baca |
|---|---|
| Memahami sistem secara keseluruhan | [architecture.md](architecture.md) |
| Melihat progres dan timeline perubahan | [progress.md](progress.md) |
| Menjalankan aplikasi di komputer sendiri | [getting-started.md](getting-started.md) |
| Mengatur environment variable dan spreadsheet | [configuration.md](configuration.md) |
| Memanggil atau menambah API | [api-reference.md](api-reference.md) |
| Memahami sheet, kolom, dan aturan agregasi | [data-model.md](data-model.md) |
| Mengubah UI, state, atau grafik | [frontend.md](frontend.md) |
| Mengubah backend atau pembacaan Google Sheets | [backend.md](backend.md) |
| Menjalankan dan menambah tes | [testing.md](testing.md) |
| Merilis ke Vercel | [deployment.md](deployment.md) |
| Meninjau model keamanan dan secret | [security.md](security.md) |
| Memperbaiki error yang muncul | [troubleshooting.md](troubleshooting.md) |
| Mengikuti konvensi kontribusi | [contributing.md](contributing.md) |
| Mengetahui alasan keputusan arsitektur | [adr/](adr/README.md) |

## Ringkasan dalam satu paragraf

Aplikasi ini adalah dashboard internal divisi Marketing berbasis **HTML, CSS, dan
JavaScript tanpa framework**. Browser memuat aset statis dari `public/`, lalu memanggil
satu endpoint Vercel Function (`POST /api`) dengan token Bearer.
Function tersebut membaca dan menulis spreadsheet **planner** (Google Sheets) serta
membaca spreadsheet **analytics** secara read-only untuk mengisi menu Dashboard. Tidak
ada database terpisah, tidak ada proses build frontend, dan tidak ada framework UI.

```text
public/  →  Vercel Function (api/index.mjs)  →  shared API handler  →  Google Sheets API
                    ├── planner (read/write)
                    └── analytics (read-only)
```

## Konvensi dokumentasi

- Bahasa: Indonesia, dengan istilah teknis standar tetap dalam bahasa Inggris
  (misalnya *deploy*, *commit*, *endpoint*, *read-only*).
- Semua path ditulis relatif terhadap root repository.
- Contoh nilai rahasia selalu berupa placeholder (`<...>`), tidak pernah nilai nyata.
- Diagram menggunakan Mermaid agar dapat dirender GitHub.
- Setiap dokumen menjelaskan **perilaku yang benar-benar ada di kode**, bukan rencana.
  Rencana dan batasan ditandai eksplisit pada bagian *Batasan* atau *Gap*.
- Perubahan perilaku wajib disertai pembaruan dokumen terkait (lihat
  [contributing.md](contributing.md)).

## Sumber kebenaran

| Topik | Sumber |
|---|---|
| Perintah dan dependency | `package.json` |
| Konfigurasi hosting | `vercel.json` |
| Nama environment variable | `.env.example` |
| Skema sheet planner | konstanta `SCHEMA` di `netlify/functions/api.mjs` |
| Kontrak data analytics | `netlify/functions/lib/social-metrics.mjs` |
| Aturan produk dan prioritas | `agents/rules/DASHBOARD_IMPLEMENTATION.md` |
| Konteks proyek | `agents/rules/content_planner_project_context.md` |

Jika dokumen dan kode berbeda, **kode adalah sumber kebenaran**. Laporkan perbedaan
tersebut sebagai bug dokumentasi.

## Struktur repository

```text
.
├── public/                    # output statis Vercel
│   ├── index.html             # shell aplikasi + urutan script
│   ├── css/
│   │   ├── styles.css         # styling utama
│   │   └── social-dashboard.css
│   ├── js/                    # script browser (global, tanpa bundler)
│   ├── assets/img/            # ikon platform
│   └── vendor/                # ECharts & Lucide + lisensi
├── api/
│   └── index.mjs              # Vercel HTTP adapter
├── netlify/functions/
│   ├── api.mjs                # shared handler + auth + CRUD planner
│   └── lib/                   # google-sheets-client, social-metrics
├── tests/                     # unit test Node test runner
├── docs/                      # dokumentasi ini
├── agents/rules/              # konteks produk & kontrak dashboard
├── references/                # submodule modern-web-guidance (tidak dideploy)
├── assets/                    # aset sumber (tidak dideploy)
├── example/                   # workbook & Apps Script contoh (diabaikan Git)
├── Kode.js                    # referensi Apps Script lama (diabaikan Git)
├── vercel.json                # output directory
├── package.json               # script & dependency
└── .env.example               # daftar environment variable
```

## Daftar isi folder

```text
docs/
├── README.md            # indeks ini
├── architecture.md      # komponen, alur data, batasan
├── progress.md          # timeline dan progres perubahan signifikan
├── getting-started.md   # setup lokal langkah demi langkah
├── configuration.md     # env vars, spreadsheet, runtime tunable
├── api-reference.md     # kontrak HTTP dan semua action
├── data-model.md        # skema sheet dan aturan agregasi
├── frontend.md          # modul browser, state, lifecycle
├── backend.md           # struktur function dan reader
├── testing.md           # strategi dan perintah tes
├── deployment.md        # rilis, verifikasi, rollback, operasi harian
├── security.md          # model auth, secret, hardening
├── troubleshooting.md   # runbook gejala → penyebab → solusi
├── contributing.md      # workflow dan konvensi kode
└── adr/                 # Architecture Decision Records
```
