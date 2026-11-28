# ADR-0002: Google Sheets sebagai penyimpanan utama

- **Status:** Accepted
- **Tanggal:** 22 November 2026

## Konteks

Data perencanaan konten dan laporan media sosial sudah berada di Google Sheets.
Pengguna sudah terbiasa melihat dan mengedit spreadsheet secara langsung. Tim ingin
menghindari infrastruktur tambahan dan biaya operasional database.

## Keputusan

Gunakan Google Sheets sebagai penyimpanan utama melalui Google Sheets API v4:

- Spreadsheet **planner** untuk CRUD aplikasi.
- Skema dan header dikelola backend (`SCHEMA` + `ensureSheets`).
- Tidak ada database relasional, ORM, atau lapisan penyimpanan lain.

## Konsekuensi

**Positif**

- Tidak ada server database yang perlu dioperasikan.
- Data dapat diperiksa dan diperbaiki langsung oleh tim non-teknis.
- Biaya rendah dan integrasi mudah dengan Apps Script.

**Negatif**

- Tidak ada transaksi; penulisan bersamaan dapat saling menimpa.
- Query terbatas; agregasi harus dilakukan di kode.
- Kuota dan latensi API membatasi skala.
- Tipe data longgar (angka vs teks) sehingga validasi harus eksplisit.
- Menghapus baris menggeser indeks; operasi harus berdasarkan ID.

## Alternatif yang ditolak

| Alternatif | Alasan ditolak |
|---|---|
| PostgreSQL/Supabase | Menambah infrastruktur dan migrasi data |
| Airtable | Biaya dan vendor lock-in baru |
| File JSON di repo | Tidak cocok untuk kolaborasi dan audit |

## Kapan ditinjau ulang

Jika muncul salah satu kondisi:

- Konflik penulisan sering terjadi.
- Volume data membuat pembacaan lambat atau melewati kuota.
- Dibutuhkan audit per pengguna atau relasi data yang kompleks.
- Kebutuhan pelaporan memerlukan query agregasi yang efisien.

Saat itu, migrasi ke database relasional dapat dipertimbangkan dengan tetap
mempertahankan Google Sheets sebagai lapisan ekspor.
