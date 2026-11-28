# Deployment dan Operasi

## 1. Model deployment

```text
git push → GitHub → Vercel
                      ├── serve public/ (tanpa build frontend)
                      └── deploy api/index.mjs sebagai Vercel Function
```

- Tidak ada build command frontend; `vercel.json` menetapkan `public/` sebagai output.
- Vercel mendeteksi `api/index.mjs` sebagai Function dan menginstal dependency runtime
  (`googleapis`) dari `package.json`.
- `api/index.mjs` mengadaptasi request/response Vercel ke handler bersama di
  `netlify/functions/api.mjs`. Folder `netlify/` masih dipakai sebagai lokasi source,
  bukan sebagai runtime deployment.
- Browser memakai endpoint `POST /api`.

## 2. Environment variable produksi

Set di **Vercel → Project → Settings → Environment Variables**:

| Variabel | Wajib | Catatan |
|---|---|---|
| `GOOGLE_SHEET_ID` | Ya | Spreadsheet planner |
| `GOOGLE_SOCIAL_SHEET_ID` | Ya | Spreadsheet analytics |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Ya | `client_email` |
| `GOOGLE_PRIVATE_KEY` | Ya | Newline sebagai `\n` |
| `API_TOKEN_SECRET` | Ya | String acak panjang |
| `GOOGLE_APPLICATION_CREDENTIALS` | **Jangan** | Hanya untuk lokal |

Setelah mengubah environment variable, **redeploy** atau restart function agar nilai
baru terbaca (function yang sedang berjalan menyimpan env saat cold start).

## 3. Prosedur rilis

1. Pastikan branch bersih dan tes lulus:
   ```sh
   npm ci
   npm run check
   npm test
   ```
2. Tinjau perubahan yang menyentuh kontrak data atau auth.
3. Push ke branch fitur, buka pull request, tunggu deploy preview.
4. Uji preview:
   - Login berhasil.
   - Dashboard menampilkan data.
   - Tidak ada error di Console/Network.
5. Merge ke branch production yang dikonfigurasi. Vercel men-deploy production otomatis.
6. Verifikasi production (bagian 4).

Jangan commit atau push tanpa persetujuan pemilik repository.

## 4. Verifikasi pascadeploy

| Cek | Cara | Harapan |
|---|---|---|
| Function hidup | `POST /api` dengan action `authenticate` | `200` + token |
| Kredensial | Buka aplikasi | Data planner termuat |
| Analytics | Buka Dashboard | KPI dan chart terisi |
| Izin analytics | Lihat warning | Tidak ada pesan 403 |
| Cache | Lihat response header | `Cache-Control: no-store` |
| Aset | Buka DevTools → Network | `echarts.min.js`, CSS, dan ikon `200` |
| Keamanan | Buka View Source | Tidak ada key, token, atau ID rahasia |

## 5. Rollback

Vercel menyimpan riwayat deployment.

1. Buka tab **Deployments** pada project Vercel.
2. Pilih deployment terakhir yang diketahui baik.
3. Gunakan opsi promote/rollback yang tersedia untuk project.

Rollback tidak mengubah spreadsheet. Jika masalah berasal dari data, perbaiki di sheet
atau ETL, bukan dengan rollback kode.

## 6. Operasi harian

| Waktu (WIB) | Proses | Pemilik |
|---|---|---|
| ±01:00 | Koleksi data platform ke sheet mentah | Apps Script |
| Setelah impor TikTok | Snapshot audience | Apps Script |
| 03:00–04:00 | ETL ke `master` dan `audience_snapshot` | Apps Script |
| Kapan saja | Pengguna membuka dashboard | Website (read-only) |

Aturan:

- Website **tidak** memicu koleksi atau ETL.
- Tombol **Muat ulang** hanya membaca ulang spreadsheet.
- Jangan menambahkan trigger per jam.
- Kesegaran data berbeda per platform; tampilkan apa adanya.

## 7. Monitoring

- **Vercel → Functions/Logs** untuk error runtime.
- Cari pesan `Kredensial Google`, `Akses ditolak`, `Header`, atau `duplikat`.
- Log tidak boleh memuat token, private key, atau isi spreadsheet.
- Untuk masalah data, bandingkan `last_updated` per platform dengan
  `sourceUpdatedAtByPlatform` pada respons API.

## 8. Biaya dan kuota

- Vercel Functions memiliki batas durasi dan kuota sesuai plan project.
- Google Sheets API memiliki kuota baca per menit.
- Setiap muat Dashboard melakukan dua pembacaan (master + audience) dan setiap operasi
  planner melakukan beberapa pembacaan.
- Hindari polling otomatis; muat ulang hanya atas aksi pengguna.

## 9. Catatan produksi yang diketahui

| Isu | Dampak | Tindakan |
|---|---|---|
| `public/assets/img/logo.png` ada di working tree tetapi belum di-commit | Deploy dari `main` masih memakai path favicon lama dan file logo belum ikut | Commit file logo bersama perubahan `index.html` |
| Folder `assets/` di root tidak ikut deploy | Perubahan di sana tidak terlihat di production | Salin aset ke `public/assets/` |
| `Kode.js` adalah referensi Apps Script | Tidak dijalankan | Jangan impor ke runtime |
| `example/` berisi workbook contoh | Tidak dipakai runtime | Jangan gunakan untuk produksi |
| Tidak ada rate limit | Endpoint dapat dipanggil berulang | Pantau log; pertimbangkan pembatasan |

## 10. Checklist sebelum mengumumkan rilis

- [ ] `npm run check` dan `npm test` lulus.
- [ ] Environment variable lengkap pada scope deployment yang benar (Preview/Production).
- [ ] Spreadsheet analytics dibagikan sebagai Viewer.
- [ ] Kode akses bukan `admin123`.
- [ ] Deploy preview diuji di desktop dan mobile.
- [ ] Tidak ada secret di repository atau `public/`.
- [ ] Dokumentasi diperbarui bila perilaku berubah.
