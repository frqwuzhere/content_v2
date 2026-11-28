# Frontend

Frontend adalah kumpulan script global tanpa bundler. Tidak ada `import`/`export` di
browser; urutan pemuatan dan global function adalah bagian dari desain.

## 1. Pemuatan aset

`public/index.html` memuat script dengan `defer`, sehingga eksekusi mengikuti urutan
dokumen setelah HTML selesai di-parse:

```text
vendor/lucide.min.js
vendor/echarts.min.js
js/social-dashboard.js   → mendefinisikan window.SocialDashboard
js/app.js                → ikon, konstanta, state S, helper, api(), render(), tema
js/app-content.js        → kalender, list, filter konten, bulk action
js/app-home.js           → Beranda
js/app-sections.js       → campaign, ide, resource, analytics, akun, pengaturan
js/app-forms.js          → form, editor, panel modal
js/app-actions.js        → export, toast, aksi cepat
js/app-bootstrap.js      → kunci akses, catatan, reload data, inisialisasi
```

Aturan penting:

- **Jangan mengubah urutan** tanpa memeriksa dependensi. `app.js` mendefinisikan
  `api()` dan `render()` yang dipakai file berikutnya; `app-bootstrap.js` harus terakhir
  karena memanggil `reload()` dan memasang handler awal.
- Banyak elemen memakai atribut `onclick="namaFungsi()"`. Fungsi tersebut harus tetap
  berupa **global function** dengan nama yang sama. Mengubahnya menjadi arrow function
  di dalam scope modul akan memutus handler.
- `window.SocialDashboard` hanya boleh berisi `mount` dan `destroy`.

## 2. Peta modul

| File | Tanggung jawab utama |
|---|---|
| `app.js` | `ICON_NAMES`, `ic()`, konstanta domain, `S`, `api()`, `esc()`, helper tanggal/angka, `applyPrefs()`, `render()`, `go()` |
| `app-content.js` | `vContent()`, tampilan kalender/list, drag-and-drop, bulk status/move/shift/delete |
| `app-home.js` | `vDash()` (Beranda), statistik, streak, daftar konten mendatang |
| `app-sections.js` | `vCampaign()`, `vIdeas()`, `vResources()`, `vAnalytics()`, `vAccounts()`, `vSettings()` |
| `app-forms.js` | `openEntity()`, `newContent()`, `dupContent()`, `openSheet()`, upload avatar, `collect()` |
| `app-actions.js` | `openExport()`, `downloadCSV()`, `toast()`, `toggleQuick()`, `openMore()` |
| `app-bootstrap.js` | `tryUnlock()`, `setToken()`, `lockNow()`, `reload()`, catatan, handler keyboard/resize, bootstrap |
| `social-dashboard.js` | Seluruh dashboard sosial: shell, filter, chart, tabel, audience, lifecycle |

## 3. State

Satu objek global `S` menyimpan seluruh state aplikasi:

```js
const S = {
  data: { accounts, contents, campaigns, ideas, resources, settings, sheetUrl },
  acc, view, cmode, range, month, sel, sort, picked, f,
  prefs: { theme, mode, side },
  ready, loading, loadErr, notes,
};
```

- `S.ready` menandakan data server sudah pernah termuat.
- `S.loading` dipakai untuk skeleton saat reload.
- `S.acc` dapat berupa ID akun atau `"all"`.
- `scoped(arr)` memfilter data berdasarkan akun aktif.

State dashboard sosial **terpisah** dari `S`. Ia hidup di closure
`social-dashboard.js` (`current`) dan hanya menyimpan filter terakhir di `savedFilters`.

### Konstanta domain

Didefinisikan di `app.js` dan dipakai lintas modul:

| Konstanta | Isi | Catatan |
|---|---|---|
| `PLATFORMS` | Instagram, TikTok, YouTube, Facebook, X / Twitter, Website | Pilihan akun dan filter |
| `CONTENT_PLATFORMS` | Salinan `PLATFORMS` | Dipakai form dan filter konten |
| `PSHORT` | Label pendek (`IG`, `TT`, `WEB`, …) | `LinkedIn` dipertahankan sebagai label legacy |
| `FORMATS` | Feed, Reels, Carousel, Story, Video | Format dasar |
| `CONTENT_FORMATS` | `FORMATS` + `Artikel` | Khusus konten |
| `STATUSES` | Idea, Draft, Content done, Scheduled, Published | Alur produksi |

`Website` menggantikan `LinkedIn` sebagai pilihan baru. Data lama berplatform
`LinkedIn` tetap ditampilkan karena nilainya dipertahankan saat render dan saat
membuka form (opsi legacy ditambahkan tanpa mengubah array global).

Field SEO (`SEOTitle`, `MetaDescription`, `Slug`, `PrimaryKeyword`,
`SecondaryKeywords`, `ImageAlt`) hanya ditampilkan ketika platform konten adalah
`Website`, melalui `contentPlatformChange()`.

## 4. Siklus render

```mermaid
flowchart TD
    A["go(view)"] --> B["render()"]
    B --> C{"view === dashboardView<br/>dan root masih ada?"}
    C -- "ya (reload)" --> D["pertahankan DOM dashboard"]
    C -- "tidak" --> E["SocialDashboard.destroy()"]
    E --> F["#view.innerHTML = viewFn()"]
    F --> G{"view === dashboardView<br/>dan S.ready?"}
    G -- ya --> H["SocialDashboard.mount(root, header, api)"]
    G -- tidak --> I["selesai"]
```

Poin yang harus dijaga:

- `render()` dipanggil pada hampir setiap aksi (ganti view, ganti akun, reload, resize
  mobile).
- Saat berpindah dari Dashboard, `destroy()` wajib dipanggil agar chart dan observer
  tidak bocor.
- Saat reload data planner, DOM dashboard dipertahankan agar grafik tidak berkedip dan
  filter tidak hilang.
- `mount()` selalu memanggil `destroy()` lebih dulu untuk mencegah listener ganda.

## 5. Lifecycle grafik

`social-dashboard.js` mengelola ECharts secara manual:

| Sumber daya | Dibuat di `mount()` | Dibersihkan di `destroy()` |
|---|---|---|
| Listener `change`/`click` pada `root` | Ya | `removeEventListener` |
| Listener `change`/`click` pada `headerRoot` | Ya | `removeEventListener` |
| `ResizeObserver` pada `root` | Ya | `disconnect()` |
| `MutationObserver` pada `data-theme`/`data-mode` | Ya | `disconnect()` |
| Instance ECharts | `makeChart()` | `chart.dispose()` |

Aturan tambahan:

- `ResizeObserver` memanggil `chart.resize()` saat sidebar atau viewport berubah.
- `MutationObserver` me-render ulang chart saat tema berganti agar warna axis dan
  tooltip mengikuti token CSS.
- Setiap `load()` menaikkan `requestId`. Respons lama diabaikan, sehingga hasil di luar
  urutan tidak menimpa hasil terbaru.
- Ada jeda minimum 350 ms pada state loading agar skeleton tidak berkedip.
- Jika `window.echarts` tidak tersedia, `makeChart()` mengembalikan `null` dan panel
  menampilkan state kosong, bukan error.

## 6. Tema

`applyPrefs()` menetapkan:

```text
<html data-theme="ocean|account|..." data-mode="light|dark" data-side="left|right">
```

Chart membaca token dari `getComputedStyle(document.documentElement)`:

```js
--ink2  → warna teks
--line  → grid dan border tooltip
--ac    → aksen
--card  → latar tooltip
```

Jangan menulis warna hard-coded di komponen baru. Jika membutuhkan warna platform,
gunakan konstanta `PLATFORM_COLORS` yang sudah ada.

## 7. Keamanan output

- `esc()` di `app.js` dan `escapeHTML()` di `social-dashboard.js` wajib dipakai untuk
  semua teks dari spreadsheet yang dimasukkan ke `innerHTML`.
- Tautan harus melewati `validLink()` (hanya `http:`/`https:`) dan memakai
  `rel="noopener noreferrer"`.
- Jangan memakai `insertAdjacentHTML` dengan data mentah.
- Jangan mengevaluasi caption atau URL sebagai HTML.

## 8. Format angka dan tanggal

- Angka: `Intl.NumberFormat("id-ID")` untuk nilai penuh, `notation: "compact"` untuk
  axis/label ringkas.
- Tanggal: `Intl.DateTimeFormat("id-ID")`; tanggal filter tetap string `YYYY-MM-DD`.
- Nilai `null` ditampilkan sebagai `N/A`, bukan `0`.
- Durasi ditampilkan `m:ss` atau `h:mm:ss`.

## 9. Aksesibilitas

- Panel chart memakai `role="img"` dan `aria-label`.
- Status pemuatan memakai `aria-live="polite"`.
- Tombol ikon memiliki `aria-label` dan `title`.
- Fokus keyboard dipertahankan pada dialog dan panel.
- Informasi tidak boleh disampaikan hanya lewat warna; sediakan teks atau bentuk.

## 10. Pitfall yang sering terjadi

| Pitfall | Akibat | Pencegahan |
|---|---|---|
| Mengubah urutan script | `api is not defined`, view kosong | Periksa dependensi sebelum mengubah `index.html` |
| Menghapus global function | `onclick` gagal senyap | Cari referensi di HTML dan string template |
| Lupa `destroy()` | Chart dan observer bocor | Selalu lewat `render()` yang sudah menangani |
| Menambah listener di `mount()` tanpa cleanup | Handler ganda | Simpan referensi dan hapus di `destroy()` |
| Memakai `Date` untuk tanggal filter | Bergeser karena timezone | Bandingkan string `YYYY-MM-DD` |
| Menampilkan `0` untuk data kosong | Laporan salah | Cek `null` sebelum format |
| Menaruh secret di JS | Bocor ke publik | Semua akses Google lewat backend |
