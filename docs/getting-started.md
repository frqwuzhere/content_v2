# Menjalankan Secara Lokal

Panduan ini menjalankan aplikasi secara lokal dengan Vercel Functions dan akses ke
Google Sheets.

## 1. Prasyarat

| Kebutuhan | Versi / catatan |
|---|---|
| Node.js | 20 LTS atau lebih baru (diuji dengan Node 22) |
| npm | 10 atau lebih baru |
| Git | Untuk clone dan submodule |
| Vercel CLI | Opsional untuk menjalankan Function lokal; pasang global (`npm install -g vercel`) |
| Google Cloud project | Untuk membuat service account |
| Google Sheets | Dua spreadsheet: planner dan analytics |

> Repository belum menetapkan `engines` di `package.json`. Jika muncul error
> Vercel CLI memerlukan Node.js 20 atau lebih baru.

## 2. Clone repository

```sh
git clone https://github.com/frqwuzhere/dashboard_markom.git
cd dashboard_markom
git submodule update --init --recursive
```

Submodule `references/modern-web-guidance` hanya berisi panduan referensi. Folder ini
di luar `public/`, sehingga tidak ikut dipublikasikan.

## 3. Instal dependency

```sh
npm ci
```

Gunakan `npm ci` (bukan `npm install`) agar versi mengikuti `package-lock.json`.

Vercel CLI sengaja tidak menjadi dependency aplikasi. Jika ingin menjalankan Function
secara lokal, pasang CLI secara global:

```sh
npm install -g vercel
```

## 4. Siapkan Google service account

1. Buka Google Cloud Console → buat atau pilih project.
2. Aktifkan **Google Sheets API**.
3. Buat **Service Account**, lalu buat **JSON key**.
4. Simpan file JSON **di luar repository**, misalnya
   `C:\Users\<nama>\.secrets\markom-service-account.json`.
5. Catat `client_email` dari file tersebut.

Jangan menaruh file JSON di dalam repository. `.gitignore` sudah memblokir pola
`service-account*.json`, `*credentials*.json`, dan nama file key yang saat ini dipakai,
tetapi kebiasaan menyimpan secret di luar repo tetap wajib.

## 5. Bagikan spreadsheet

| Spreadsheet | Izin untuk `client_email` | Env var |
|---|---|---|
| Planner | **Editor** (backend menulis) | `GOOGLE_SHEET_ID` |
| Analytics | **Viewer** (backend hanya membaca) | `GOOGLE_SOCIAL_SHEET_ID` |

Tab planner yang dibuat otomatis oleh backend jika belum ada: `Accounts`, `Contents`,
`Campaigns`, `Ideas`, `Resources`, `Settings`.

Tab analytics yang harus sudah ada: `master` dan `audience_snapshot`.

## 6. Buat file `.env`

```sh
cp .env.example .env
```

Isi nilai berikut:

```dotenv
GOOGLE_SHEET_ID=<id spreadsheet planner>
GOOGLE_SOCIAL_SHEET_ID=<id spreadsheet analytics>
GOOGLE_APPLICATION_CREDENTIALS=<path absolut ke JSON key di luar repo>
API_TOKEN_SECRET=<string acak panjang>
```

`GOOGLE_SERVICE_ACCOUNT_EMAIL` dan `GOOGLE_PRIVATE_KEY` boleh dikosongkan untuk lokal
karena file JSON sudah dipakai. Untuk deployment, keduanya wajib diisi.

Membuat secret acak:

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

## 7. Jalankan

```sh
npm run check   # validasi sintaks file backend
npm test        # unit test backend
npm run serve   # memakai Vercel CLI global
```

`npm run serve` menjalankan static server dan Functions. Buka URL lokal yang ditampilkan
oleh Vercel CLI.

## 8. Verifikasi pertama

1. Layar kunci muncul. Kode bawaan adalah `admin123` jika `Settings.AccessHash` belum
   diubah.
2. Setelah masuk, halaman **Beranda** tampil dan data planner termuat.
3. Buka menu **Dashboard** (grup *Laporan*). KPI, grafik, tabel konten teratas, dan
   audience harus muncul.
4. Buka DevTools → Network. Pastikan `POST /api` mengembalikan 200
   dan body `{ data: ... }`.
5. Ganti kode akses di **Pengaturan → Kode akses** agar tidak memakai kode bawaan.

## 9. Error umum saat pertama kali

| Gejala | Penyebab umum | Perbaikan |
|---|---|---|
| `Kredensial Google belum tersedia` | Env var kosong atau file key tidak terbaca | Periksa `.env`, path absolut, dan restart `npm run dev` |
| `Akses ditolak. Bagikan spreadsheet…` (403) | Spreadsheet belum dibagikan ke `client_email` | Bagikan ulang dengan izin yang benar |
| `Spreadsheet atau tab master tidak ditemukan` (404) | ID salah atau tab `master` belum ada | Periksa `GOOGLE_SOCIAL_SHEET_ID` dan nama tab |
| `Header master tidak lengkap: …` | Kolom analytics berubah | Samakan header dengan [data-model.md](data-model.md) |
| `Variabel GOOGLE_SOCIAL_SHEET_ID belum diatur` | Env var analytics kosong | Isi di `.env`, restart dev server |
| Halaman kosong tanpa error | Cache browser lama | Hard reload; cek Console |

Daftar lengkap ada di [troubleshooting.md](troubleshooting.md).

## 10. Setelah selesai

- Jangan commit `.env`, file JSON service account, atau `Kode.js`.
- Jalankan `npm test` sebelum membuka pull request.
- Ikuti [contributing.md](contributing.md) untuk konvensi kode dan commit.
