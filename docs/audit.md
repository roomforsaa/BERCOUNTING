# Audit dan Refactoring: BERCOUNTING

## Inventaris sebelum

- 6 halaman HTML: `index.html`, `integral.html`, `differentiation.html`,
  `differential.html`, `linear-algebra.html` (dan `index` sebagai beranda).
- `script.js`: 1.764 baris, satu file global, memuat logika integral, turunan,
  persamaan diferensial, dan aljabar linear.
- `style.css`: 19.053 byte, gaya tunggal.
- Tidak ada `package.json`, uji, dokumentasi developer, atau repositori Git
  lokal. Repository GitHub `roomforsaa/BERCOUNTING` hanya memuat README dan
  berkas aplikasi.

## Keputusan pengelompokan

SATU proyek: BERCOUNTING adalah kalkulator matematika dengan empat mode yang
berbagi fondasi mathjs/LaTeX dan gaya. Tidak perlu repositori terpisah per mode.

## Refactoring

- Membuat `js/core/math.js`, `integration.js`, `derivative.js`,
  `differential.js`, dan `linear-algebra.js`.
- Membuat `js/pages/integral.js`, `differentiation.js`, `differential.js`, dan
  `linear-algebra.js` untuk DOM/rendering.
- Memindahkan CSS ke `css/style.css`.
- Mengganti `onclick` global dengan tombol ber-`id` dan listener DOM.
- Mempertahankan `legacy/script.original.js` dan `legacy/README.md`.
- Menggabungkan blok responsif HP dari remote ke `css/style.css` dan
  menormalkan spasi/trailing whitespace HTML.
- Menghapus `script.js` dan `style.css` akar yang sudah diganti modul dan
  `css/style.css`.
- Menambahkan `package.json`, `tests/`, README, LICENSE, dan `docs/audit.md`.

Perbaikan yang muncul: menghapus blok komentar duplikat pada bagian
differentiation, memastikan modul hanya menginisialisasi halaman yang memiliki
elemen DOM-nya, dan menormalkan impor `prevNotation` pada modul turunan.

## Verifikasi

- `node --check` pada sembilan berkas JS: lulus.
- `npm install`: lulus; `package-lock.json` dibuat; mathjs dimutakhirkan
  ke 15.3.0 dan `npm audit` tidak menemukan kerentanan.
- `npm test`: 12 passed, 0 failed.
- Smoke test browser:
  - Integral Simpson `∫₀² x² dx` dengan n=4: hasil 2.666667.
  - Turunan pertama `x²`: `f′(x) = 2⋅x`.
  - Separabel `dy/dx = 2*x`, kondisi (0,1): hasil `y = x² + 1`.
  - Linear `dy/dx = -y`, kondisi (0,1): hasil `y = (0+1)/e^x`.
  - Determinan matriks `[[2,1],[1,3]]`: 5.
  - Sistem `[[2,1],[1,-1]] b=[5,1]`: solusi (2,1).
- Bukti perhitungan: `CALC-008` (integrasi numerik) dan `CALC-009`
  (determinan/invers).
- Server lokal `http://localhost:8081/` dipakai untuk smoke test.

## Keterbatasan

- mathjs/MathJax dari CDN; membutuhkan internet.
- Solver simbolik mini terbatas pada fungsi yang dapat diuraikan modul.
- Aljabar linear maksimal 6×6.
- Belum ada uji UI otomatis Playwright; smoke test manual dilakukan.
