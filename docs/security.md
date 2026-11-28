# Keamanan

Dokumen ini menjelaskan model keamanan yang **benar-benar diterapkan**, batasannya, dan
langkah pengerasan yang disarankan.

## 1. Model autentikasi

```mermaid
flowchart LR
    K["Kode akses"] -->|"codeHash()"| H["Hash"]
    H -->|"dibandingkan"| S["Settings.AccessHash"]
    S -->|"HMAC-SHA256"| T["Token 30 hari"]
    T -->|"Bearer"| API["Semua action"]
```

| Aspek | Implementasi |
|---|---|
| Jenis | Satu kode akses bersama untuk semua pengguna |
| Penyimpanan kode | Hash di `Settings.AccessHash` |
| Token | Payload `{hash, exp}` + HMAC-SHA256, base64url |
| Masa berlaku | 30 hari |
| Penyimpanan token | `localStorage` ("Ingat") atau `sessionStorage` |
| Verifikasi | Signature + expiry + hash, `timingSafeEqual` |
| Pencabutan | Hanya dengan mengganti kode akses (mengubah hash) |
| Identitas pengguna | Tidak ada |

### Konsekuensi

- Tidak ada audit trail per pengguna; semua aksi tampak berasal dari akun yang sama.
- Tidak ada role atau izin granular.
- Siapa pun yang memiliki kode akses memiliki akses penuh ke data planner.
- Token yang dicuri berlaku sampai kedaluwarsa atau kode diganti.

## 2. Batasan yang perlu diketahui

| Batasan | Risiko | Mitigasi saat ini |
|---|---|---|
| Kode akses bersama | Tidak ada atribusi, sulit dicabut per orang | Ganti kode bila ada karyawan keluar |
| Pembatasan percobaan hanya di klien | Penyerang dapat memanggil API langsung | Belum ada rate limit server |
| `codeHash()` bukan fungsi hash kriptografis | Hash 53-bit, bukan pengganti password hashing | Kode akses sebaiknya panjang dan acak |
| `AccessHash` ikut terkirim pada `getAllData` | Pemegang token dapat mencoba brute force offline | Pertimbangkan menghapus dari payload |
| Token di `localStorage` | Dapat dibaca jika terjadi XSS | Escaping output dan CSP |
| Tidak ada CSP | Permukaan XSS lebih luas | Tinjau penambahan header CSP melalui Vercel |

## 3. Manajemen secret

| Secret | Lokasi yang benar | Jangan |
|---|---|---|
| `GOOGLE_PRIVATE_KEY` | Environment variable Vercel | Commit, tempel di chat, simpan di `public/` |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Environment variable Vercel | Hard-code di JS |
| `API_TOKEN_SECRET` | Environment variable Vercel | Gunakan nilai pendek atau dapat ditebak |
| File JSON service account | Di luar repository | Simpan di root project |
| `.env` | Lokal, tidak dilacak Git | Commit atau unggah |

`.gitignore` sudah mengecualikan:

```text
.env
.env.*            (kecuali .env.example)
service-account*.json
google-credentials*.json
**/*service-account*.json
**/*credentials*.json
Kode.js
.netlify/
.vercel/
example/
```

### File sensitif lokal

Simpan `.env` dan file JSON service account di luar repository bila memungkinkan.
Pola umum file tersebut sudah diabaikan Git, tetapi `.gitignore` bukan pengganti
penyimpanan secret yang aman. Jika key pernah dibagikan atau masuk ke riwayat Git,
rotasi key di Google Cloud Console dan hapus key lama.

## 4. Izin Google

| Spreadsheet | Scope | Izin akun layanan |
|---|---|---|
| Planner | `.../auth/spreadsheets` | Editor |
| Analytics | `.../auth/spreadsheets.readonly` | Viewer |

- Analytics memakai scope read-only dan tidak pernah memanggil `ensureSheets`.
- Jangan menaikkan scope analytics menjadi read/write.
- Jika satu service account dipakai untuk keduanya, pastikan kode analytics tetap
  memakai scope read-only.

## 5. Keamanan output (XSS)

Data dari spreadsheet adalah **input tidak tepercaya**.

| Lokasi | Perlindungan |
|---|---|
| `app.js` | `esc()` untuk semua teks di template |
| `social-dashboard.js` | `escapeHTML()` untuk caption, judul, platform |
| Tautan | `validLink()` hanya mengizinkan `http:`/`https:` |
| Tautan eksternal | `rel="noopener noreferrer"` |

Aturan:

- Jangan memakai `innerHTML` dengan data mentah.
- Jangan memakai `eval`, `new Function`, atau `javascript:` URL.
- Jika menambah kolom baru, escape sebelum render.
- Caption boleh berisi HTML dari platform; perlakukan sebagai teks biasa.

## 6. Transport dan header

- Semua trafik deployment Vercel melalui HTTPS.
- API mengembalikan `Cache-Control: no-store`.
- Token dikirim lewat header `Authorization`, bukan cookie, sehingga tidak rentan CSRF
  klasik.
- Belum ada header CSP, `X-Content-Type-Options`, atau `Referrer-Policy` kustom.

Contoh konfigurasi header yang dapat ditambahkan pada `vercel.json` (tinjau dan uji
sebelum menerapkan):

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "X-Frame-Options", "value": "DENY" }
      ]
    }
  ]
}
```

CSP perlu diuji karena aplikasi memakai inline `onclick` dan style dinamis; CSP ketat
akan memblokirnya.

## 7. Prosedur rotasi

### Mengganti kode akses

1. Masuk sebagai pengguna yang berwenang.
2. **Pengaturan → Kode akses → Simpan kode**.
3. Semua token lama otomatis tidak valid karena `hash` berubah.

### Merotasi service account

1. Buat key baru di Google Cloud Console.
2. Perbarui `GOOGLE_PRIVATE_KEY` dan `GOOGLE_SERVICE_ACCOUNT_EMAIL` di Vercel.
3. Redeploy.
4. Hapus key lama di Google Cloud.
5. Hapus file JSON lama dari mesin developer.

### Merotasi `API_TOKEN_SECRET`

1. Buat nilai acak baru.
2. Perbarui di Vercel dan redeploy.
3. Semua sesi berakhir; pengguna harus memasukkan kode lagi.

## 8. Checklist pengerasan

- [ ] Ganti kode bawaan `admin123`.
- [ ] Gunakan kode akses panjang dan acak.
- [ ] Pastikan `API_TOKEN_SECRET` minimal 32 byte acak.
- [ ] Pastikan analytics hanya dibagikan sebagai Viewer.
- [ ] Pindahkan service account JSON keluar dari repository.
- [ ] Pertimbangkan menghapus `AccessHash` dari respons `getAllData`.
- [ ] Pertimbangkan rate limit pada `authenticate`.
- [ ] Pertimbangkan CSP dan header keamanan.
- [ ] Tinjau log Vercel secara berkala untuk pola penyalahgunaan.
- [ ] Siapkan rencana migrasi ke akun per pengguna jika kebutuhan audit muncul.

## 9. Pelaporan insiden

Jika secret diduga bocor:

1. Rotasi key/secret terkait segera.
2. Cabut akses spreadsheet dari akun layanan lama.
3. Periksa log Vercel untuk pemanggilan mencurigakan.
4. Ganti kode akses aplikasi.
5. Catat kejadian, dampak, dan tindakan di dokumen internal tim.
