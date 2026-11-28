# Testing

## 1. Perintah

```sh
npm run check   # node --check untuk api.mjs dan dua library
npm test        # node --test tests/*.test.mjs
```

Tidak ada script lint, typecheck, build, atau E2E. Jangan mengklaim menjalankan
perintah yang tidak ada.

## 2. Strategi

Tes difokuskan pada **logika murni** yang paling mudah salah:

- Normalisasi dan validasi baris `master`.
- Deduplikasi dan parsing tanggal audience.
- Agregasi KPI, rate tertimbang, dan filter inklusif.
- Pengurutan dan pagination.
- Resolusi kredensial tanpa menyentuh jaringan.

Tes tidak memanggil Google API. Semua input berupa objek sintetis dan tidak berisi
data pengguna nyata.

## 3. Cakupan saat ini

`tests/social-metrics.test.mjs`:

| Tes | Yang dijaga |
|---|---|
| ID besar, reactions Facebook, nol vs kosong | `platform_content_id` tetap string; `0` bukan `null` |
| Durasi nol dan kosong | `durationSeconds` membedakan `0` dan `null` |
| ID duplikat dan tanggal tidak valid | Gagal keras, bukan double-count |
| Rate tertimbang dan batas inklusif | `commonEngagementRate` = 15% pada contoh 100/300 views |
| Serial tanggal + `captured_at` Indonesia | Deduplikasi dan growth butuh dua observasi |
| Ranking dan pagination | Nilai `null` di akhir, halaman kedua benar |

`tests/google-sheets-client.test.mjs`:

| Tes | Yang dijaga |
|---|---|
| Env menang atas file yang tidak terbaca | Deployment tidak rusak oleh path lokal |
| `\n` literal dinormalisasi | Private key deployment valid |
| Fallback ke file JSON | Pengembangan lokal tetap jalan |
| File hilang/JSON rusak/tidak lengkap | Mengembalikan `null`, bukan crash |
| Tidak ada sumber kredensial | `null` dan pesan tunggal yang jelas |

## 4. Menambah tes

1. Buat atau tambahkan di `tests/*.test.mjs`.
2. Impor fungsi dari `netlify/functions/lib/`.
3. Gunakan `node:test` dan `node:assert/strict`.
4. Jangan memakai data nyata; gunakan ID dan angka fiktif.
5. Untuk fungsi yang memakai `Date`, injeksikan nilai atau pilih tanggal tetap agar
   hasil deterministik.
6. Jalankan `npm test` dan pastikan semua lulus.

Contoh kerangka:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { buildDashboardResponse } from "../netlify/functions/lib/social-metrics.mjs";

test("deskripsi perilaku yang dijaga", () => {
  const data = buildDashboardResponse([], [], {
    startDate: "2026-01-01",
    endDate: "2026-01-31",
  });
  assert.equal(data.kpis.contentCount, 0);
  assert.equal(data.kpis.views, null);
});
```

## 5. Kasus yang sebaiknya ditambahkan

- [ ] Handler `api.mjs`: method selain POST, body tidak valid, action tidak dikenal.
- [ ] Token: signature salah, token kedaluwarsa, hash berubah.
- [ ] `getSocialDashboardData`: header kurang, `master` kosong, audience gagal.
- [ ] Interaksi: total tersimpan berbeda dari komponen → warning.
- [ ] `views_type` bertanda *unverified* yang tidak dikenal → warning definisi views.
- [ ] XSS: caption berisi `<script>` dan URL `javascript:`.
- [ ] `pageSize` > 100 dipotong; `page` negatif menjadi 1.
- [ ] Snapshot audience di hari yang sama dengan tipe tanggal berbeda.
- [ ] TikTok tanpa observasi baru → `stale: true`.

## 6. QA manual sebelum rilis

Jalankan `npm run dev`, lalu periksa:

| Skenario | Harapan |
|---|---|
| Buka aplikasi tanpa token | Layar kunci tampil, tidak ada data bocor |
| Kode salah 5× | Pesan salah, jeda percobaan singkat |
| Login lalu reload halaman | Tetap masuk jika "Ingat" dicentang |
| Navigasi Dashboard → Konten → Dashboard 5× | Tidak ada chart ganda, tidak ada error console |
| Ganti tema terang/gelap | Chart, axis, dan tooltip ikut berubah |
| Perkecil jendela ke lebar mobile | Layout satu kolom, tidak ada overflow horizontal |
| Ubah filter tanggal/platform | KPI, chart, tabel, dan audience konsisten |
| Filter tanpa hasil | Empty state jelas, bukan `0` palsu |
| Audience gagal dibaca | Warning tampil, data konten tetap ada |
| Matikan jaringan lalu Muat ulang | Pesan error dan tombol coba lagi |
| Logout/lock | Token dan cache dibersihkan, layar kunci tampil |
| Buka spreadsheet planner dari Pengaturan | Tautan benar |

## 7. Gap yang diketahui

- Tidak ada tes otomatis untuk UI, lifecycle chart, atau resize.
- Tidak ada tes integrasi terhadap Google Sheets.
- Tidak ada lint/format otomatis; konsistensi bergantung review.
- Tidak ada CI yang menjalankan `npm test` pada pull request.

Jika menambahkan CI, gunakan perintah yang sudah ada (`npm ci`, `npm run check`,
`npm test`) dan jangan menambahkan build step yang mengubah cara deploy.
