# Model Data

Aplikasi memakai dua spreadsheet dengan kontrak yang berbeda. Jangan mencampur
keduanya.

| Spreadsheet | Akses | Pemilik skema |
|---|---|---|
| Planner | Read/write | Backend (`SCHEMA` di `api.mjs`) |
| Analytics | Read-only | Apps Script ETL di luar repository |

## 1. Spreadsheet planner

### 1.1 Tab dan kolom

Backend membuat tab dan menambahkan kolom yang hilang secara otomatis. Urutan kolom
mengikuti konstanta `SCHEMA`.

**Accounts**

| Kolom | Keterangan |
|---|---|
| `ID` | ID akun, dibuat otomatis (`ACC-XXXXXXXX`) |
| `Name` | Nama tampilan akun |
| `Handle` | Username/handle |
| `Platform` | Instagram, Facebook, TikTok, YouTube, dsb. |
| `AvatarUrl` | URL atau data URI avatar |
| `Color` | Warna aksen akun (hex) |
| `TargetPerWeek` | Target publikasi per minggu |
| `Notes` | Catatan bebas |

**Contents**

| Kolom | Keterangan |
|---|---|
| `ID` | `CNT-XXXXXXXX` |
| `AccountID` | Relasi ke `Accounts.ID` |
| `Date`, `Time` | Jadwal publikasi (`YYYY-MM-DD`, `HH:mm`) |
| `Title`, `Caption`, `Hashtags` | Materi konten |
| `Platform`, `Format`, `Status` | Dimensi planner |
| `Campaign`, `Pillar` | Pengelompokan |
| `Checklist` | JSON string progres produksi |
| `Links` | JSON string array tautan referensi |
| `PostLink`, `ResultLink` | Tautan publikasi dan hasil |
| `Reach`, `Views`, `Likes`, `Comments`, `Shares`, `Saves` | Metrik manual (planner, bukan analytics) |
| `ReachSrc`, `MetricsSrc`, `AutoMetrics`, `MetricsAt` | Metadata sumber metrik |
| `PostedDate`, `PostedTime` | Waktu aktual tayang |
| `SEOTitle`, `MetaDescription`, `Slug`, `PrimaryKeyword`, `SecondaryKeywords`, `ImageAlt` | Metadata SEO |
| `Notes` | Catatan |
| `UpdatedAt` | Diisi server setiap simpan (`YYYY-MM-DD HH:mm`) |

**Campaigns**: `ID`, `AccountID`, `Name`, `StartDate`, `EndDate`, `Goal`, `Color`,
`Status`, `Notes`.

**Ideas**: `ID`, `AccountID`, `Title`, `Pillar`, `Format`, `Platform`, `Priority`,
`Status`, `Links`, `Notes`, `CreatedAt`.

**Resources**: `ID`, `AccountID`, `Title`, `Category`, `Url`, `Notes`.

**Settings**: pasangan `Key`, `Value`. Key yang dikenal antara lain `AccessHash`,
`AppName`, `Owner`, `CreatorName`, `CreatorRole`, `LogoUrl`, `Notes`.

### 1.2 Aturan penulisan

- `saveRecord` melakukan upsert berdasarkan `ID`; baris baru ditambahkan di akhir.
- `deleteRecord`/`bulkDelete` menghapus baris berdasarkan `ID`, bukan nomor baris.
- `Links` dan `Checklist` disimpan sebagai JSON string; frontend mem-parse dengan aman.
- Nilai kosong disimpan sebagai sel kosong, bukan string `"null"`.
- `USER_ENTERED` dipakai saat menulis, sehingga Google Sheets dapat menafsirkan angka
  dan tanggal.

## 2. Spreadsheet analytics — `master`

Satu baris = **satu publikasi pada satu platform**. Cross-post dihitung terpisah.
Kolom wajib (urutan tidak harus sama, pencocokan berdasarkan header):

| Kolom | Tipe | Semantik |
|---|---|---|
| `content_id` | string unik | Prefix `ig_`, `fb_`, `tt_`, `yt_` + ID native |
| `platform_content_id` | string | ID native; jangan diubah ke Number |
| `platform` | enum | `Instagram`, `Facebook`, `TikTok`, `YouTube` |
| `published_date` | `YYYY-MM-DD` | Tanggal lokal Asia/Jakarta |
| `published_time` | `HH:mm:ss` | Boleh null |
| `title` | string/null | Judul |
| `caption` | string/null | Caption |
| `content_type` | enum | Image, Carousel, Reels, Video, Shorts, Live Stream, Story, Mixed, Other, Unknown |
| `url` | URL/null | Tautan publikasi |
| `views` | angka/null | Views kumulatif yang dilaporkan |
| `views_type` | string/null | Definisi sumber, mis. `post_media_view`, `provider_viewers_unverified` |
| `reach` | angka/null | Opsional |
| `unique_views` | angka/null | Opsional |
| `likes` | angka/null | Bukan total reactions Facebook |
| `reactions` | angka/null | Reactions Facebook, terpisah dari likes |
| `comments` | angka/null | Komentar |
| `shares` | angka/null | Share |
| `saves` | angka/null | Tidak tersedia di semua platform |
| `interactions` | angka/null | Total dari ETL; divalidasi ulang oleh backend |
| `common_interactions` | angka/null | Primary + komentar, hanya jika keduanya ada |
| `interaction_completeness` | enum | Complete, Partial, Unavailable |
| `duration_seconds` | angka/null | Opsional |
| `avg_watch_time_seconds` | angka/null | Opsional, belum dipakai dashboard |
| `category` | string/null | Opsional, boleh kosong |
| `last_updated` | teks | `YYYY-MM-DD HH:mm:ss` waktu sumber |

### 2.1 Validasi

`normalizeMasterRows()` akan **melempar error** (bukan menampilkan angka salah) jika:

- `content_id` kosong atau duplikat.
- `platform` tidak termasuk empat platform.
- `published_date` bukan tanggal ISO yang valid.

Nilai metrik yang tidak valid (mis. `"1.2K"`, negatif, teks) menjadi `null` dan
menghasilkan warning kualitas data. Blank **tidak** diubah menjadi nol.

### 2.2 ID besar

`platform_content_id` tetap string. Jangan pernah memakai `Number()` pada ID karena
ID YouTube/TikTok dapat melebihi `Number.MAX_SAFE_INTEGER`.

## 3. Spreadsheet analytics — `audience_snapshot`

| Kolom | Tipe | Semantik |
|---|---|---|
| `snapshot_date` | serial tanggal atau ISO | Tanggal observasi |
| `platform` | enum | Empat platform |
| `account_id` | string | ID akun; TikTok boleh berupa handle |
| `followers` | angka/null | IG, FB, TikTok |
| `subscribers` | angka/null | YouTube |
| `captured_at` | serial datetime atau teks | Waktu capture |

### 3.1 Normalisasi

- Serial angka dikonversi dengan epoch **1899-12-30**, dibulatkan ke bawah ke tanggal.
- Teks `YYYY-MM-DD` dan `DD/MM/YYYY` diterima.
- `captured_at` menerima serial, `DD/MM/YYYY [HH:mm[:ss]]`, atau string yang dapat
  di-parse `Date.parse`.
- Duplikat `platform + account_id + snapshot_date` dideduplikasi; observasi dengan
  `captured_at` terbaru menang dan memunculkan warning.
- Baris dengan tanggal/platform/akun tidak valid dilewati dengan warning, bukan
  menggagalkan seluruh dashboard.

### 3.2 Aturan tampilan audience

- Nilai terbaru = observasi terakhir dengan `snapshot_date <= endDate`.
- `stale` jika selisih dengan `endDate` lebih dari **7 hari**.
- `predatesStart` jika observasi terakhir berada sebelum `startDate`.
- `growth` hanya dihitung jika ada **minimal dua** observasi aktual di dalam rentang
  dan kedua nilai tidak null. Tidak ada interpolasi.
- Total gabungan adalah jumlah audiens akun, **bukan** orang unik.
- Jangan menjumlahkan snapshot per konten.

## 4. Aturan agregasi dashboard

Semua agregasi berada di `buildDashboardResponse()` dan memakai cohort baris yang sama
setelah filter tanggal dan platform.

### 4.1 Filter

- `startDate` dan `endDate` inklusif.
- Perbandingan tanggal memakai string `YYYY-MM-DD`, sehingga tidak terpengaruh timezone
  browser.
- Default: 1 Januari tahun berjalan sampai hari ini (WIB).

### 4.2 KPI

| KPI | Rumus | Null handling |
|---|---|---|
| `contentCount` | jumlah baris | selalu angka |
| `views` | jumlah `views` yang tersedia | `null` jika tidak ada satu pun |
| `primaryEngagement` | Facebook: `reactions`; lainnya: `likes` | `null` jika tidak ada |
| `comments`, `shares`, `saves` | jumlah nilai tersedia | `null` jika tidak ada |
| `interactions` | jumlah komponen yang tersedia (primary, komentar, share, save) | `null` jika semua kosong |
| `commonEngagementRate` | `100 × Σ common_interactions / Σ views` pada baris yang memenuhi syarat | `null` jika denominator 0 |

Baris memenuhi syarat rate jika `commonInteractions !== null`, `views !== null`, dan
`views > 0`. Rate dihitung **tertimbang** (bukan rata-rata rate per konten).

`interactions` dari sheet tidak dipakai sebagai sumber utama. Jika berbeda dari jumlah
komponen, dashboard memakai hasil hitung dan menambahkan warning.

### 4.3 Coverage

Setiap metrik mengembalikan `{ value, validCount, totalCount }`. Gunakan coverage untuk
menjelaskan bahwa angka adalah jumlah dari data yang tersedia, bukan seluruh cohort.

### 4.4 Tren

- Dikelompokkan berdasarkan **tanggal publikasi**, bukan tanggal pembacaan.
- `granularity`: `day` (`YYYY-MM-DD`), `week` (Senin, `YYYY-MM-DD`), `month`
  (`YYYY-MM`).
- Setiap grup berisi `period`, `platform`, dan agregat yang sama seperti KPI.
- Tidak ada perhitungan pertumbuhan harian views.

### 4.5 Peringkat konten

- `sortBy`: `views`, `interactions`, `comments`, atau `publishedDate`.
- Nilai `null` diletakkan paling akhir.
- Tie-break memakai `contentId` agar urutan stabil.
- Pagination diterapkan setelah pengurutan; `total` adalah jumlah seluruh baris cohort.

### 4.6 Distribusi jenis konten

- Dihitung dari `content_type` yang sudah dinormalisasi.
- Nilai kosong menjadi `Unknown`.
- Donut hanya menampilkan persentase jika total positif.

## 5. Yang tidak boleh dilakukan

- Mengubah `content_id` atau `platform_content_id` menjadi angka.
- Mengisi metrik kosong dengan `0`.
- Menjumlahkan `likes` dan `reactions` Facebook sekaligus.
- Menjumlahkan `interactions` tersimpan dengan komponen.
- Menyebut `views` sebagai reach atau unique viewers.
- Menganggap blank audience sebagai nol atau melakukan interpolasi.
- Menulis apa pun ke spreadsheet analytics dari website.
