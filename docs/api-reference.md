# Referensi API

## 1. Transport

| Item | Nilai |
|---|---|
| URL | `POST /api` |
| Content-Type | `application/json` |
| Autentikasi | `Authorization: Bearer <token>` |
| Method lain | `405` dengan `{ "error": "Gunakan POST." }` |
| Cache | `Cache-Control: no-store` pada semua respons |

### Format request

```json
{
  "action": "getAllData",
  "args": []
}
```

`action` harus string dan `args` harus array. Jika tidak, server mengembalikan
`500` dengan `Format permintaan tidak valid.`

### Format respons

Sukses:

```json
{ "data": { } }
```

Gagal:

```json
{ "error": "pesan yang aman ditampilkan ke pengguna" }
```

Frontend `api(fn, ...args)` mengirim `{ action: fn, args }` dan mengembalikan
`result.data` saja. Semua pemanggilan dari UI harus lewat helper ini agar token
otomatis disertakan.

## 2. Autentikasi

```mermaid
sequenceDiagram
    participant B as Browser
    participant F as api.mjs
    B->>F: authenticate(code)
    F->>F: codeHash(code) == Settings.AccessHash ?
    F-->>B: { data: { token } }
    B->>F: action lain + Bearer token
    F->>F: verifikasi HMAC + exp + hash
    F-->>B: data
```

- Token berisi payload `{ hash, exp }`, ditandatangani HMAC-SHA256 dengan
  `API_TOKEN_SECRET`, berlaku **30 hari**.
- `validToken` membandingkan signature dengan `timingSafeEqual`.
- Jika `Settings.AccessHash` berubah, semua token lama langsung tidak valid.
- Kode akses salah → `401` dengan `Kode akses salah.`
- Token kedaluwarsa/tidak cocok → `401` dengan
  `Sesi berakhir. Masukkan kembali kode akses.`

Contoh:

```bash
curl -X POST http://localhost:3000/api \
  -H "Content-Type: application/json" \
  -d '{"action":"authenticate","args":["admin123"]}'
```

## 3. Daftar action

| Action | `args` | Mengembalikan | Menulis? |
|---|---|---|---|
| `authenticate` | `[kode]` | `{ token }` | Tidak |
| `getAllData` | `[]` | Semua data planner | Tidak* |
| `getSocialDashboardData` | `[filter]` | Data dashboard sosial | Tidak |
| `saveRecord` | `[sheet, record]` | Record tersimpan | Ya |
| `deleteRecord` | `[sheet, id]` | `true`/`false` | Ya |
| `bulkDelete` | `[sheet, ids[]]` | Jumlah baris terhapus | Ya |
| `bulkUpdate` | `[sheet, ids[], patch]` | Jumlah baris terubah | Ya |
| `deleteAccount` | `[accountId]` | `true` | Ya |
| `saveSettings` | `[object]` | `true` | Ya |
| `savePrefs` | `[object]` | `true` | Tidak** |
| `exportToSheet` | `[opsi]` | — | Tidak (belum tersedia) |
| `syncMetrics` | `[]` | — | Tidak (belum tersedia) |

\* `getAllData` memanggil `ensureSheets()` yang dapat membuat tab/header yang belum ada.
\** `savePrefs` hanya mengembalikan `true`; preferensi disimpan di perangkat.

### `getAllData`

Mengembalikan objek:

```json
{
  "accounts": [],
  "contents": [],
  "campaigns": [],
  "ideas": [],
  "resources": [],
  "settings": {},
  "sheetUrl": "https://docs.google.com/spreadsheets/d/<id>/edit"
}
```

Setiap baris sheet dipetakan menjadi objek dengan nama header sebagai kunci. Baris
tanpa nilai di kolom pertama diabaikan.

### `saveRecord`

- `sheet` harus salah satu dari `Accounts`, `Contents`, `Campaigns`, `Ideas`,
  `Resources`.
- Jika `record.ID` kosong, server membuat ID baru dengan prefix:
  `ACC-`, `CNT-`, `CMP-`, `IDE-`, `RES-` + 8 karakter UUID.
- `Contents` selalu mendapat `UpdatedAt`; `Ideas` mendapat `CreatedAt` bila kosong.
- Nilai `null`/`undefined` disimpan sebagai sel kosong; objek disimpan sebagai JSON
  string.
- Penulisan memakai `valueInputOption: USER_ENTERED`.
- Mengembalikan record final (termasuk ID dan timestamp).

### `deleteRecord`

`args[1]` adalah ID. Mengembalikan `true` jika ada baris terhapus. Catatan: ID dikirim
sebagai argumen kedua, misalnya `api("deleteRecord", "Ideas", id)`.

### `bulkDelete` / `bulkUpdate`

Keduanya memakai `sheet` + array ID. `bulkUpdate` menerapkan `patch` ke setiap baris
yang cocok dan memperbarui `UpdatedAt` untuk `Contents`.

### `deleteAccount`

Menghapus akun dan seluruh baris milik akun tersebut pada `Contents`, `Campaigns`,
`Ideas`, dan `Resources`. Operasi ini **tidak dapat dibatalkan** dari UI.

### `saveSettings`

Menerima objek key/value. Setiap key ditulis ke tab `Settings` (baris baru jika belum
ada). Dipakai untuk `AccessHash`, `Notes`, `AppName`, `Owner`, `LogoUrl`, dan lainnya.

## 4. `getSocialDashboardData`

### Request

```json
{
  "action": "getSocialDashboardData",
  "args": [{
    "startDate": "2026-01-01",
    "endDate": "2026-11-22",
    "platforms": ["Instagram", "Facebook", "TikTok", "YouTube"],
    "granularity": "month",
    "sortBy": "views",
    "page": 1,
    "pageSize": 10
  }]
}
```

| Field | Default | Validasi |
|---|---|---|
| `startDate` | 1 Januari tahun berjalan (WIB) | `YYYY-MM-DD`, tanggal nyata |
| `endDate` | hari ini (WIB) | `YYYY-MM-DD`, `>= startDate` |
| `platforms` | semua platform | subset dari 4 platform |
| `granularity` | `month` | `day`, `week`, `month` |
| `sortBy` | `views` | `views`, `interactions`, `comments`, `publishedDate` |
| `page` | `1` | minimal 1 |
| `pageSize` | `20` | 1–100 |

Nilai tidak valid untuk `granularity`/`sortBy` akan jatuh ke default, bukan error.
Tanggal dan platform yang tidak valid menghasilkan error.

### Response

```json
{
  "filters": { "startDate": "...", "endDate": "...", "platforms": [], "granularity": "month", "sortBy": "views", "page": 1, "pageSize": 10 },
  "fetchedAt": "2026-11-22T...Z",
  "sourceUpdatedAtByPlatform": { "Instagram": null, "Facebook": "...", "TikTok": null, "YouTube": null },
  "warnings": ["..."],
  "kpis": {
    "contentCount": 0,
    "views": null,
    "primaryEngagement": null,
    "comments": null,
    "shares": null,
    "saves": null,
    "interactions": null,
    "commonEngagementRate": null,
    "coverage": {
      "views": { "value": null, "validCount": 0, "totalCount": 0 },
      "primaryEngagement": { "value": null, "validCount": 0, "totalCount": 0 },
      "comments": { "value": null, "validCount": 0, "totalCount": 0 },
      "shares": { "value": null, "validCount": 0, "totalCount": 0 },
      "saves": { "value": null, "validCount": 0, "totalCount": 0 },
      "interactions": { "value": null, "validCount": 0, "totalCount": 0 },
      "rateEligibleCount": 0,
      "rateTotalCount": 0
    }
  },
  "trends": [{ "period": "2026-11", "platform": "Instagram", "...": "agregat" }],
  "platforms": [{ "platform": "Instagram", "...": "agregat" }],
  "contentTypes": [{ "contentType": "Reels", "count": 3 }],
  "interactionBreakdown": [{ "metric": "Komentar", "value": 0, "validCount": 0, "totalCount": 0 }],
  "audience": {
    "latest": [{ "platform": "Instagram", "accountId": "...", "metricName": "followers", "value": 0, "snapshotDate": "2026-11-20", "stale": false, "predatesStart": false }],
    "trends": [{ "platform": "Instagram", "accountId": "...", "period": "2026-11-20", "value": 0 }],
    "growth": [{ "platform": "Instagram", "accountId": "...", "fromDate": "...", "toDate": "...", "change": 0 }],
    "warnings": []
  },
  "topContent": { "rows": [], "total": 0, "page": 1, "pageSize": 10 }
}
```

Setiap baris pada `trends`, `platforms`, dan `topContent.rows` memakai field yang sama
seperti objek hasil `normalizeMasterRows` (lihat [data-model.md](data-model.md)),
misalnya `contentId`, `views`, `primaryEngagement`, `interactions`,
`commonInteractions`, `durationSeconds`, `url`.

### Error khusus dashboard

| Kondisi | Status | Pesan publik |
|---|---|---|
| `GOOGLE_SOCIAL_SHEET_ID` kosong | 500 | `Variabel GOOGLE_SOCIAL_SHEET_ID belum diatur…` |
| Kredensial tidak ada | 500 | `Kredensial Google belum tersedia…` |
| `master` 403 | 500 | `Akses ditolak. Bagikan spreadsheet… izin Viewer.` |
| `master` 404 | 500 | `Spreadsheet atau tab master tidak ditemukan…` |
| `master` gagal lain | 500 | `Tab master gagal dibaca…` |
| `master` kosong | 500 | `Data dashboard sosial gagal dibaca…` (detail hanya di log) |
| Header master tidak lengkap | 500 | `Data dashboard sosial gagal dibaca…` (detail hanya di log) |
| `audience_snapshot` gagal | 200 | Warning; data konten tetap dikirim |

Pesan error mentah dari Google tidak pernah diteruskan ke browser. `api.mjs`
menggantinya dengan pesan umum untuk action dashboard. Detail seperti nama kolom yang
hilang hanya muncul pada log Function server-side, bukan di UI.

## 5. Status code

| Status | Arti |
|---|---|
| `200` | Sukses |
| `401` | Kode akses salah atau sesi berakhir |
| `405` | Method bukan POST |
| `500` | Kesalahan validasi, konfigurasi, atau Google API |

Tidak ada `404` dari function sendiri: action yang tidak dikenal menghasilkan `500`
dengan `Aksi tidak didukung: <nama>`.

## 6. Menambah action baru

1. Tambahkan `case` di `dispatch()` **setelah** blok `validToken`.
2. Validasi seluruh input; jangan mempercayai `args`.
3. Gunakan `publicMessage` untuk error yang aman ditampilkan.
4. Jangan menambahkan skema autentikasi baru.
5. Tambahkan tes untuk logika murni di `tests/`.
6. Perbarui tabel di dokumen ini.
