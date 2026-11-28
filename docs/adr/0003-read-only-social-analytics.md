# ADR-0003: Spreadsheet analytics terpisah dan read-only

- **Status:** Accepted
- **Tanggal:** 22 November 2026

## Konteks

Data metrik media sosial dihasilkan oleh proses di luar aplikasi:

- Apps Script mengumpulkan data dari API Instagram, Facebook, dan YouTube.
- TikTok diimpor semi-otomatis.
- ETL harian menulis ke sheet `master` dan `audience_snapshot`.

Website hanya perlu menampilkan data tersebut. Menulis dari website akan menciptakan
dua sumber kebenaran dan berisiko merusak hasil ETL.

## Keputusan

1. Gunakan **spreadsheet terpisah** untuk analytics (`GOOGLE_SOCIAL_SHEET_ID`),
   berbeda dari spreadsheet planner.
2. Backend analytics memakai scope
   `https://www.googleapis.com/auth/spreadsheets.readonly`.
3. Website tidak pernah memanggil `ensureSheets`, menulis, atau memicu ETL pada
   spreadsheet analytics.
4. ETL tetap menjadi otoritas pemetaan metrik (termasuk fallback views Facebook dan
   definisi viewers TikTok).
5. Jika analytics tidak tersedia, dashboard menampilkan error yang jelas; tidak ada
   fallback ke data planner atau angka nol.

## Konsekuensi

**Positif**

- Pemisahan tanggung jawab yang jelas: ETL menulis, website membaca.
- Risiko kerusakan data analytics berkurang drastis.
- Izin dapat dibatasi ke Viewer.
- Bug ETL dan bug tampilan dapat diisolasi.

**Negatif**

- Dua spreadsheet harus dikonfigurasi dan dibagikan.
- Perubahan skema ETL dapat memutus dashboard; header divalidasi agar gagal cepat.
- Kesegaran data bergantung sepenuhnya pada proses eksternal.

## Alternatif yang ditolak

| Alternatif | Alasan ditolak |
|---|---|
| Satu spreadsheet untuk planner dan analytics | Mencampur izin dan risiko tulis |
| Website menulis hasil agregasi | Duplikasi data dan sumber konflik |
| Website memanggil API platform langsung | Menyimpan token platform dan menambah beban |
| Fallback ke data planner | Menampilkan angka yang tidak sebanding |

## Kapan ditinjau ulang

Jika website perlu memicu refresh ETL, itu harus menjadi action terpisah dengan
otorisasi eksplisit dan idempotensi, bukan bagian dari pembacaan dashboard.
