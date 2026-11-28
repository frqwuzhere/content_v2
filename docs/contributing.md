# Panduan Kontribusi

## 1. Prinsip kerja

1. **Jangan merombak yang sudah bekerja.** Perubahan kecil dan terfokus lebih mudah
   ditinjau dan di-rollback.
2. **Satu sumber kebenaran.** Data planner ditulis lewat backend; data analytics dibaca
   read-only.
3. **Jangan menambah dependency tanpa alasan kuat.** Stack sengaja minimal.
4. **Perbarui dokumentasi pada perubahan yang sama.** Dokumentasi yang basi lebih buruk
   daripada tidak ada.
5. **Jangan mengklaim pengujian yang tidak dijalankan.**

## 2. Alur kerja Git

```text
main                 → production
feat/<ringkas>       → fitur
fix/<ringkas>        → perbaikan
docs/<ringkas>       → dokumentasi
```

Langkah:

```sh
git switch -c feat/nama-fitur
# kerjakan perubahan
npm run check
npm test
git add <file>
git commit -m "feat: deskripsi singkat"
git push -u origin feat/nama-fitur
```

- Jangan commit `.env`, file JSON service account, atau `Kode.js`.
- Jangan push ke `main` tanpa persetujuan.
- Satu pull request = satu tujuan.

### Format commit

Gunakan prefix yang jelas:

```text
feat: menambah filter content type pada dashboard
fix: mencegah chart ganda saat kembali ke dashboard
docs: menambah runbook kredensial
refactor: memisahkan helper agregasi interaksi
test: menambah kasus pageSize > 100
```

## 3. Gaya kode

Mengikuti konvensi repository:

- JavaScript ESM untuk backend; script global untuk browser.
- Indentasi konsisten dengan file sekitarnya (2 spasi).
- Nama fungsi deskriptif dan kecil; hindari singkatan yang tidak jelas.
- Komentar menjelaskan **mengapa**, bukan mengulang isi baris.
- Kode multi-baris yang mudah dibaca. Jangan menulis satu baris panjang atau
  men-minify kode sendiri.
- Konfigurasi terpusat (konstanta di atas file, bukan angka ajaib di tengah fungsi).
- Tidak ada `console.log` yang tertinggal; gunakan `console.warn` hanya untuk kondisi
  yang memang perlu diperhatikan.
- Teks UI dalam bahasa Indonesia yang konsisten.

### Frontend

- Escape semua data eksternal sebelum masuk `innerHTML`.
- Pertahankan global function yang dipanggil `onclick`.
- Jangan mengubah urutan script di `index.html` tanpa memeriksa dependensi.
- Chart harus di-`dispose` saat unmount.
- Gunakan token CSS, bukan warna hard-coded.
- Sediakan state loading, empty, error, dan zero yang berbeda.

### Backend

- Validasi semua input dari `args`.
- Gunakan allowlist nama sheet.
- Jangan mengembalikan error mentah Google ke browser.
- Pertahankan scope read-only untuk analytics.
- Jangan menambah skema autentikasi baru.

## 4. Checklist perubahan berdasarkan jenis

### Menambah view/menu

- [ ] Tambahkan entri di `VIEWS`.
- [ ] Tambahkan ke `RNAV`/`BNAV` bila perlu.
- [ ] Buat fungsi `vNamaView()` di file yang sesuai.
- [ ] Daftarkan di objek pemetaan `render()`.
- [ ] Pastikan `destroy()` dipanggil bila view memakai chart/observer.
- [ ] Uji navigasi bolak-balik.

### Menambah kolom data

- [ ] Tambahkan ke `SCHEMA` di `api.mjs`.
- [ ] Perbarui form/field di `app-forms.js` bila perlu.
- [ ] Escape nilai saat render.
- [ ] Perbarui [data-model.md](data-model.md).
- [ ] Pastikan data lama yang kosong ditangani sebagai `null`, bukan `0`.

### Menambah action API

- [ ] Tambahkan `case` setelah `validToken`.
- [ ] Validasi argumen.
- [ ] Gunakan `publicMessage` untuk error yang aman.
- [ ] Tambahkan tes logika murni.
- [ ] Perbarui [api-reference.md](api-reference.md).

### Menambah chart

- [ ] Pastikan ada sumber data yang valid (jangan mengarang metrik).
- [ ] Gunakan `makeChart()` dan daftarkan di `current.charts`.
- [ ] Tangani `null` dan total nol.
- [ ] Pastikan tooltip menampilkan nilai penuh.
- [ ] Uji mode gelap dan lebar mobile.

## 5. Review checklist

Sebagai peninjau, periksa:

- [ ] Perubahan sesuai tujuan dan tidak melebar.
- [ ] Tidak ada secret atau data pengguna nyata.
- [ ] Null vs zero ditangani benar.
- [ ] Semua teks dari spreadsheet di-escape.
- [ ] Tautan divalidasi dan memakai `rel="noopener noreferrer"`.
- [ ] Tidak ada listener/observer/chart yang bocor.
- [ ] Perilaku lama tetap berjalan (Beranda, Konten, Campaign, Ide, Resource,
      Analytics planner, Akun, Pengaturan, login).
- [ ] Tes dan `npm run check` lulus.
- [ ] Dokumentasi diperbarui.

## 6. Definition of Done

Sebuah perubahan dianggap selesai jika:

1. Perilaku yang diminta berfungsi di desktop dan mobile.
2. Tidak ada error di Console/Network.
3. `npm run check` dan `npm test` lulus.
4. Tidak ada regresi pada menu lain.
5. Dokumentasi terkait diperbarui.
6. Tidak ada secret yang masuk repository.
7. Perubahan dijelaskan di deskripsi pull request, termasuk apa yang **belum**
   diverifikasi.

## 7. Batasan yang tidak boleh dilanggar

- Jangan memigrasikan ke framework atau menambahkan bundler tanpa persetujuan.
- Jangan mengubah spreadsheet analytics dari website.
- Jangan mengubah jadwal ETL/trigger.
- Jangan menambahkan metrik yang tidak memiliki sumber data.
- Jangan mengganti kode akses bersama dengan skema auth baru secara diam-diam.
- Jangan mengubah kontrak respons API tanpa memperbarui frontend dan tes.
