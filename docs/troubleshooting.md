# Troubleshooting (Runbook)

Gunakan urutan ini saat ada masalah: **gejala → penyebab paling mungkin → tindakan**.
Selalu cek **DevTools Console/Network** dan **Vercel Function logs** sebelum mengubah
kode.

## 1. Login dan sesi

### Layar kunci menampilkan "Kode akses salah"

| Kemungkinan | Tindakan |
|---|---|
| Kode memang salah | Coba kode yang berlaku |
| `Settings.AccessHash` berbeda dari kode yang diketahui | Buka spreadsheet → tab `Settings`, atau ganti hash lewat pemilik data |
| Mencoba terlalu cepat | Tunggu ±15 detik (pembatasan di klien) |

Jika kode bawaan masih dipakai, nilainya `admin123`. Ganti segera setelah berhasil
masuk.

### "Sesi berakhir. Masukkan kembali kode akses."

- Token kedaluwarsa (30 hari) atau `Settings.AccessHash` berubah.
- `API_TOKEN_SECRET` berubah setelah deploy.
- Tindakan: masukkan kode akses lagi. Jika berulang, periksa apakah `API_TOKEN_SECRET`
  konsisten di environment.

### Login berhasil tetapi data tidak muncul

1. Buka Network → cari `POST .../api` dengan action `getAllData`.
2. Jika `500`, baca pesan `error`.
3. Periksa environment dan izin spreadsheet (bagian 2).

## 2. Kredensial dan izin Google

### "Kredensial Google belum tersedia…"

Penyebab: tidak ada kombinasi kredensial yang valid.

Tindakan:

1. Pastikan `GOOGLE_SERVICE_ACCOUNT_EMAIL` dan `GOOGLE_PRIVATE_KEY` terisi di Vercel.
2. Untuk lokal, pastikan `GOOGLE_APPLICATION_CREDENTIALS` menunjuk file yang ada.
3. Pastikan private key memakai `\n` literal, bukan newline yang terpotong.
4. Redeploy setelah mengubah env.

### "Akses ditolak. Bagikan spreadsheet… izin Viewer." (403)

- Spreadsheet analytics belum dibagikan ke `client_email`.
- Tindakan: Share → tambahkan email service account → **Viewer**.
- Untuk planner, gunakan **Editor**.

### "Spreadsheet atau tab master tidak ditemukan." (404)

- `GOOGLE_SOCIAL_SHEET_ID` salah, atau
- tab bernama tepat `master` tidak ada (case-sensitive).

Tindakan: periksa URL spreadsheet dan nama tab.

### "Header master tidak lengkap: …" atau "Sheet master kosong…"

Pesan detail ini muncul di **Vercel Function logs**; browser hanya menerima pesan umum
`Data dashboard sosial gagal dibaca…`.

- Kolom analytics berubah atau terhapus → bandingkan header dengan
  [data-model.md](data-model.md) bagian 2, atau perbaiki ETL.
- Tab `master` ada tetapi tidak punya baris data → pastikan ETL sudah berjalan.
- Jangan mengakali dengan menambah kolom palsu.

## 3. Dashboard sosial

### Dashboard kosong tetapi planner normal

- `master` gagal dibaca → lihat pesan error di panel.
- `audience_snapshot` gagal → hanya warning; data konten tetap muncul.
- Filter tanggal terlalu sempit → perluas rentang.

### KPI menampilkan `N/A`

Bukan bug. Artinya tidak ada nilai valid pada cohort terpilih. Periksa:

- `views`/`likes`/`comments` di `master` memang kosong atau tidak valid.
- Platform yang dipilih tidak memiliki konten pada rentang tersebut.
- Nilai seperti `1.2K` tidak dikenali dan dianggap `null`.

### Angka berbeda dari spreadsheet

- `interactions` dihitung ulang dari komponen; kolom tersimpan hanya untuk validasi.
- `views` hanya menjumlah nilai yang tersedia (lihat `coverage`).
- Facebook memakai `reactions`, bukan `likes`.
- Baris duplikat atau tanggal tidak valid akan menggagalkan request, bukan
  dijumlahkan.

### Grafik tidak muncul

1. Pastikan `public/vendor/echarts.min.js` ada dan mengembalikan `200`.
2. Cek Console: `echarts is not defined` berarti file gagal dimuat.
3. Jika hanya satu chart kosong, kemungkinan tidak ada data untuk metrik tersebut.
4. Setelah pindah view, chart harus di-`dispose`. Chart ganda menandakan `destroy()`
   tidak terpanggil.

### Chart tidak menyesuaikan lebar sidebar

- `ResizeObserver` mengamati `root`. Jika root diganti tanpa `mount()`, observer putus.
- Pastikan perubahan layout terjadi di dalam root dashboard.

### Tema gelap membuat teks chart tidak terbaca

- Chart membaca token CSS saat render. Jika tema diubah tanpa memicu
  `MutationObserver`, chart memakai warna lama.
- Periksa bahwa perubahan dilakukan lewat `applyPrefs()` (mengubah `data-theme` /
  `data-mode`).

## 4. Data planner

### Perubahan tidak tersimpan

- Cek response `saveRecord` di Network.
- `401` → sesi berakhir.
- `Sheet tidak dikenal` → nama sheet harus salah satu dari allowlist.
- Pastikan akun layanan masih punya izin Editor.

### Baris baru menimpa baris lain

- `saveRecord` mencocokkan `ID`. ID duplikat akan menimpa baris pertama yang cocok.
- Periksa apakah dua pengguna menambahkan baris bersamaan.

### Kolom baru tidak muncul

- Tambahkan nama kolom ke `SCHEMA` di `api.mjs`.
- `ensureSheets()` akan menambahkannya pada request berikutnya.
- Untuk data lama, kolom baru akan kosong.

### Export ke Sheet gagal

- `exportToSheet` memang belum diimplementasikan dan mengembalikan error.
- Gunakan **Download CSV**.
- `syncMetrics` juga belum tersedia; metrik diisi manual di detail konten.

## 5. Deployment dan build

### Deploy sukses tetapi aplikasi error

1. Cek apakah Function `api/index.mjs` muncul pada deployment Vercel.
2. Cek log untuk `Cannot find module`.
3. Pastikan `googleapis` ada di `dependencies`, bukan `devDependencies`.
4. Pastikan `vercel.json` menunjuk `public` dan Function entry point `api/index.mjs` ada.

### Environment berubah tetapi tidak berefek

- Function yang sedang berjalan memakai env saat cold start.
- Tindakan: redeploy atau trigger function baru.

### `npm run dev` gagal

| Gejala | Tindakan |
|---|---|
| Port lokal dipakai | Hentikan proses lain atau jalankan `vercel dev --listen 3001` |
| `vercel` tidak dikenal | Pasang Vercel CLI global (`npm install -g vercel`), lalu jalankan `npm run serve` |
| `EBADENGINE` | Gunakan Node 20/22 |
| `EPERM` saat Vercel CLI membuat symlink di Windows | Aktifkan Developer Mode Windows atau jalankan development di environment yang mendukung symbolic links; ini tidak menunjukkan error pada handler aplikasi |

## 6. Aset dan tampilan

### Favicon 404

`public/index.html` pada `main` memakai `../assets/img/logo.png`, sedangkan file
`public/assets/img/logo.png` baru ada di working tree (belum di-commit). Tindakan:
commit file logo beserta perubahan `index.html`, lalu deploy ulang. Jika masih 404,
pastikan path `/assets/img/logo.png` ada di folder `public/`.

### Ikon platform tidak muncul

- File ada di `public/assets/img/` dan direferensikan sebagai `/assets/img/...`.
- Pastikan nama file sama persis (termasuk tanda hubung).

### Layout rusak di mobile

- Cek `isMob()` dan media query `max-width: 760px`.
- Pastikan tidak ada elemen dengan lebar tetap yang menyebabkan overflow horizontal.

## 7. Cara mengumpulkan bukti

Saat melaporkan bug, sertakan:

1. Waktu kejadian (WIB) dan halaman.
2. Action API yang gagal dan status code.
3. Pesan `error` dari response (bukan screenshot saja).
4. Console error lengkap.
5. Platform dan filter yang dipilih.
6. Apakah masalah muncul di deploy preview, production, atau lokal.

Jangan pernah menyertakan token, private key, atau isi spreadsheet mentah.
