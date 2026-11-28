# ADR-0001: Vanilla JS + Netlify Functions, tanpa migrasi framework

- **Status:** Superseded by ADR-0005 (hosting target)
- **Tanggal:** 22 November 2026

## Konteks

Aplikasi sudah berjalan dengan HTML, CSS, dan JavaScript biasa. Tidak ada bundler,
tidak ada framework, dan tidak ada build step frontend. Tim kecil, kebutuhan berubah
cepat, dan prioritas utama adalah menjaga aplikasi tetap berjalan sambil menambah
dashboard media sosial.

Referensi visual (Art Design Pro) menggunakan Vue 3 + Vite, tetapi itu adalah
referensi tampilan, bukan target teknologi.

## Keputusan

Pertahankan stack saat ini:

- HTML/CSS/JS statis di `public/`.
- Netlify Functions (Node ESM) untuk backend.
- Apache ECharts sebagai distribusi browser yang di-pin di `public/vendor/`.
- Tidak ada framework, bundler, atau TypeScript.

## Konsekuensi

**Positif**

- Tidak ada biaya migrasi dan risiko regresi besar.
- Deploy sederhana: push ke Git, Netlify men-deploy `public/`.
- Tidak ada toolchain yang perlu dirawat.
- Waktu muat cepat karena tidak ada runtime framework.

**Negatif**

- Tidak ada module system di browser; script bergantung pada urutan dan global.
- Tidak ada type checking; kesalahan baru terdeteksi saat runtime atau tes.
- Komponen tidak dapat di-reuse semudah di framework.
- Perlu disiplin manual untuk lifecycle (listener, observer, chart).

**Netral**

- ECharts tetap dapat menghasilkan visual setara referensi.
- Pola UI dari Art Design Pro diadaptasi, bukan disalin.

## Alternatif yang ditolak

| Alternatif | Alasan ditolak |
|---|---|
| Migrasi ke Vue 3 + Vite | Biaya besar, tidak ada kebutuhan produk yang mendesak |
| Menambah bundler saja | Menambah kompleksitas tanpa manfaat langsung |
| SPA framework ringan | Tetap memerlukan migrasi seluruh UI |

## Kapan ditinjau ulang

Jika muncul kebutuhan yang sulit dipenuhi tanpa framework: state kompleks lintas
komponen, routing berbasis URL, atau tim bertambah besar dan membutuhkan komponen
bersama.
