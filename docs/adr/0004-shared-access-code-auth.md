# ADR-0004: Autentikasi satu kode akses bersama

- **Status:** Accepted (sementara)
- **Tanggal:** 22 November 2026

## Konteks

Aplikasi digunakan oleh tim Marketing internal. Kebutuhan awal adalah mencegah akses
publik tanpa membangun sistem akun, database pengguna, atau penyedia identitas. Data
yang dilindungi adalah perencanaan konten dan metrik sosial, bukan data keuangan
sensitif.

## Keputusan

Gunakan satu kode akses bersama:

1. Pengguna memasukkan kode akses.
2. Server menghitung `codeHash(code)` dan membandingkannya dengan
   `Settings.AccessHash`.
3. Server mengembalikan token HMAC-SHA256 berisi `{ hash, exp }` dengan masa berlaku
   30 hari.
4. Setiap request berikutnya membawa `Authorization: Bearer <token>`.
5. Mengganti kode akses mengubah hash dan otomatis membatalkan semua token lama.

Tidak ada akun per pengguna, role, atau audit trail.

## Konsekuensi

**Positif**

- Implementasi sederhana, tanpa tabel pengguna.
- Tidak ada biaya layanan identitas.
- Onboarding cepat untuk anggota tim.
- Token tidak bergantung pada cookie, sehingga tidak rentan CSRF klasik.

**Negatif**

- Tidak ada atribusi aksi per pengguna.
- Tidak ada izin granular (semua atau tidak sama sekali).
- Kode bersama sulit dicabut untuk satu orang saja.
- Pembatasan percobaan hanya di klien; server belum memiliki rate limit.
- `AccessHash` ikut terkirim pada `getAllData`, sehingga pemegang token dapat
  melakukan brute force offline terhadap kode.
- Token di `localStorage` dapat dicuri jika terjadi XSS.

## Mitigasi saat ini

- Kode akses dapat diganti dari Pengaturan.
- Signature diverifikasi dengan `timingSafeEqual`.
- Semua output dari spreadsheet di-escape.
- Analytics memakai scope read-only.

## Alternatif yang ditolak (untuk saat ini)

| Alternatif | Alasan belum dipakai |
|---|---|
| Netlify Identity / Auth0 | Menambah dependency dan alur onboarding |
| Login Google (OAuth) | Perlu konsol OAuth dan pemetaan domain |
| Akun per pengguna di Sheets | Kompleksitas dan risiko keamanan password |
| Basic Auth di Netlify | Tidak fleksibel untuk API dan UI |

## Kapan ditinjau ulang

Migrasikan ke autentikasi per pengguna jika salah satu terjadi:

- Dibutuhkan audit siapa mengubah konten.
- Ada kebutuhan role (mis. editor vs viewer).
- Jumlah pengguna bertambah dan pencabutan akses per orang menjadi penting.
- Muncul temuan keamanan yang memerlukan identitas individual.

Rencana migrasi harus mempertahankan kontrak `{ action, args }` dan tidak mengubah
frontend secara besar-besaran.
