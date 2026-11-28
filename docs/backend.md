# Backend

Backend menggunakan Vercel Function `api/index.mjs` sebagai adapter HTTP. Logic API
bersama dan dua library masih berada di `netlify/functions/` untuk mempertahankan
perilaku yang ada; lokasi folder tersebut tidak berarti deployment menggunakan Netlify.
Semuanya ESM (`"type": "module"`).

```text
api/
└── index.mjs                     # adapter Vercel untuk request/response
netlify/functions/
├── api.mjs                      # handler HTTP, auth, dispatch, CRUD planner
└── lib/
    ├── google-sheets-client.mjs # resolusi kredensial + Sheets client
    └── social-metrics.mjs       # normalisasi, agregasi, reader analytics
```

## 1. `api.mjs`

### 1.1 Handler

```js
export const handler = async (event) => { ... }
```

Alur:

1. Tolak method selain `POST` (`405`).
2. Parse body JSON; validasi `action` (string) dan `args` (array).
3. Buat Sheets client dengan scope default `spreadsheets`.
4. Ambil Bearer token dari header (case-insensitive).
5. Panggil `dispatch.call({ token }, sheets, action, args)`.
6. Adapter `api/index.mjs` meneruskan status, header, dan body; handler membungkus hasil
   sukses dengan `{ data }` dan error dengan `{ error }`.

Semua respons memakai header:

```http
Content-Type: application/json; charset=utf-8
Cache-Control: no-store
```

### 1.2 Autentikasi

| Fungsi | Peran |
|---|---|
| `codeHash(code)` | Hash non-kriptografis (53-bit) dari kode akses |
| `tokenFor(hash)` | Payload `{hash, exp}` + HMAC-SHA256 |
| `validToken(token, hash)` | Verifikasi signature, expiry, dan hash |

`API_TOKEN_SECRET` wajib ada; jika tidak, `tokenFor` melempar error. Perbandingan
signature memakai `timingSafeEqual` untuk menghindari timing attack.

### 1.3 `ensureSheets(sheets)`

Dipanggil sebelum operasi planner. Perilakunya:

- Membaca metadata spreadsheet.
- Membuat tab yang belum ada.
- Menambahkan kolom yang belum ada (memperluas grid jika perlu).
- Menulis header untuk tab kosong.

Fungsi ini **tidak menghapus** data dan **tidak** dipanggil untuk spreadsheet
analytics.

### 1.4 `sheetRows(sheets, name)`

- Membaca `'<name>'!A:ZZ`.
- Baris pertama menjadi header; sisanya dipetakan menjadi objek `{ header: value }`.
- Baris dengan kolom pertama kosong diabaikan.
- Nilai yang tidak ada menjadi `""` (bukan `undefined`).

### 1.5 Operasi tulis

| Fungsi | Catatan |
|---|---|
| `saveRecord` | Upsert berdasarkan `ID`; membuat ID dan timestamp bila perlu |
| `deleteRows` | Menghapus baris berdasarkan `ID`, diurutkan dari bawah agar indeks stabil |
| `bulkUpdate` | Patch banyak baris; memperbarui `UpdatedAt` untuk `Contents` |
| `saveSettings` | Upsert key/value pada tab `Settings` |
| `deleteAccount` | Menghapus akun dan seluruh data miliknya |

ID baru: `${PREFIX}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`.

### 1.6 Penanganan error

- Error internal tidak boleh bocor. Gunakan `Object.assign(new Error(msg), { statusCode, publicMessage })`.
- `publicMessage` dipakai untuk pesan yang aman ditampilkan.
- Untuk `getSocialDashboardData` dengan status ≥ 500, pesan diganti dengan kalimat
  umum agar detail infrastruktur tidak terkirim ke browser.

## 2. `lib/google-sheets-client.mjs`

### 2.1 `resolveServiceAccountCredentials({ env, readFileImpl })`

Urutan resolusi:

1. `GOOGLE_SERVICE_ACCOUNT_EMAIL` + `GOOGLE_PRIVATE_KEY`.
2. File `GOOGLE_APPLICATION_CREDENTIALS`.
3. `null`.

Private key dari env dinormalisasi: `\n` literal → newline.

`readFileImpl` dapat diinjeksi agar mudah diuji tanpa filesystem.

### 2.2 `createGoogleSheetsClient({ scopes, missingMessage, missingPublicMessage })`

- Membuat `google.auth.JWT` dari kredensial.
- Mengembalikan instance `google.sheets({ version: "v4", auth })`.
- Caller menentukan scope:
  - Planner: `https://www.googleapis.com/auth/spreadsheets`
  - Analytics: `https://www.googleapis.com/auth/spreadsheets.readonly`

Prinsip: **least privilege**. Jangan menaikkan scope analytics menjadi read/write.

## 3. `lib/social-metrics.mjs`

### 3.1 Fungsi yang diekspor

| Fungsi | Sifat | Kegunaan |
|---|---|---|
| `normalizeMasterRows(rows)` | murni | Validasi dan normalisasi baris `master` |
| `normalizeAudienceRows(rows)` | murni | Deduplikasi dan normalisasi snapshot audience |
| `buildDashboardResponse(master, audience, request, options)` | murni | Filter, agregasi, ranking, audience |
| `getSocialDashboardData(request)` | I/O | Baca spreadsheet lalu panggil builder |

Fungsi murni sengaja dipisah agar dapat diuji tanpa jaringan.

### 3.2 `getSocialDashboardData`

```js
const [masterResult, audienceResult] = await Promise.allSettled([...]);
```

- Membaca `'master'!A:Y` dan `'audience_snapshot'!A:F` secara paralel.
- `master` wajib berhasil; `audience_snapshot` opsional.
- `master` kosong → error.
- Header wajib divalidasi oleh `rowsToObjects`; header hilang → error yang menyebut
  kolomnya.
- Kode error Google dipetakan ke pesan publik:
  - `403` → izin Viewer belum diberikan.
  - `404` → spreadsheet/tab tidak ditemukan.
  - lainnya → pesan umum.

### 3.3 Normalisasi metrik

`normalizeMetric()`:

- `null`/`undefined`/`""` → `null`.
- Angka finite ≥ 0 → angka.
- String digit (boleh desimal) → angka.
- Selain itu → `null` (bukan `0`).

### 3.4 Agregasi

Lihat [data-model.md](data-model.md) bagian 4 untuk rumus lengkap. Ringkasnya:

- `sumAvailable()` mengembalikan `{ value, validCount, totalCount }` dan `null` jika
  tidak ada nilai.
- `interactions` dihitung dari komponen, bukan dari kolom tersimpan.
- Rate interaksi memakai denominator views dari baris yang memenuhi syarat.
- Tren dikelompokkan menurut tanggal publikasi.
- Ranking menempatkan `null` di akhir dengan tie-break `contentId`.

## 4. Menambah action baru

```js
// api.mjs — di dalam dispatch(), setelah blok validToken
case "namaActionBaru": {
  const [arg1] = args;
  // validasi input
  return hasil;
}
```

Checklist:

- [ ] Validasi tipe dan rentang setiap argumen.
- [ ] Jangan pernah mempercayai input untuk nama sheet; gunakan allowlist `PREFIX`.
- [ ] Gunakan `publicMessage` untuk error yang tampil di UI.
- [ ] Jangan menambah skema autentikasi baru.
- [ ] Tambahkan tes bila logikanya murni.
- [ ] Perbarui [api-reference.md](api-reference.md).

## 5. Menambah modul library

- Tempatkan di `netlify/functions/lib/` selama shared handler masih menggunakan lokasi
  source tersebut; perubahan lokasi perlu memperbarui adapter, tes, dan dokumentasi.
- Ekspor fungsi murni bila memungkinkan.
- Jangan membaca `process.env` di level modul jika nilainya bisa berubah saat tes;
  baca di dalam fungsi atau terima parameter.
- Tambahkan file ke `npm run check` jika perlu validasi sintaks otomatis.

## 6. Batasan dan risiko

| Batasan | Implikasi |
|---|---|
| Stateless, tanpa cache | Setiap request membaca Sheets; latensi bergantung Google |
| Batas waktu function | Hindari operasi tulis massal dalam satu request |
| Tidak ada transaksi | Dua penulisan bersamaan dapat saling menimpa |
| Tidak ada rate limit | Endpoint dapat dipanggil berulang oleh pemegang token |
| `ensureSheets` pada setiap operasi | Menambah round-trip; jangan dipanggil di jalur baca analytics |

## 7. Konvensi kode backend

- ESM, `import` eksplisit, tanpa default export selain `handler`.
- Nama fungsi deskriptif dan kecil.
- Komentar menjelaskan **mengapa**, bukan mengulang kode.
- Jangan menambahkan dependency tanpa kebutuhan yang jelas.
- Jangan mengubah kontrak respons tanpa memperbarui frontend dan tes.
