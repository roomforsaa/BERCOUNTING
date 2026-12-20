# BERCOUNTING

Kalkulator web statis untuk menjelaskan banyak masalah matematika disertai
langkah-langkah pengerjaan. Berisi empat kalkulator: integral numerik,
turunan, persamaan diferensial biasaorde satu, dan aljabar linear.

## Fitur

- **Integral:** Riemann sum (titik kiri), trapezium, dan Simpson; menampilkan
  tabel titik, koefisien, dan langkah.
- **Turunan:** turunan ke-1 sampai ke-5; aturan pecahan ditangani khusus
  dengan langkah bertahap.
- **Persamaan diferensial:** metode separabel dan persamaan linear order satu
  dengan faktor integrasi; kondisi awal opsional.
- **Aljabar linear:** determinan, invers matriks, sistem `Ax = b`, dan perkalian
  matriks; reduksi Gauss-Jordan dengan langkah.

Semua jawaban ditampilkan dalam LaTeX dan diproses MathJax.

## Cara menjalankan

Aplikasi statis, tanpa build. Butuh internet untuk memuat mathjs 15.3.0 dan
MathJax dari CDN.

```bash
cd BERCOUNTING
python3 -m http.server 8081
```

Buka `http://localhost:8081/`. Halaman kalkulator tersedia di
`integral.html`, `differentiation.html`, `differential.html`, dan
`linear-algebra.html`.

## Uji

```bash
npm install
npm test
```

Uji memakai `mathjs` dan Node test runner; 12 uji mencakup integrasi numerik,
turunan bentuk pecahan, persamaan separabel/linear, determinan, invers, sistem
linear, dan perkalian matriks.

## Struktur

```text
BERCOUNTING/
├── index.html                  Halaman utama
├── integral.html               Kalkulator integral
├── differentiation.html        Kalkulator turunan
├── differential.html           Kalkulator persamaan diferensial
├── linear-algebra.html         Kalkulator aljabar linear
├── css/style.css               Gaya
├── js/core/
│   ├── math.js                 Utilitas mathjs/LaTeX/format
│   ├── integration.js          Metode numerik integrasi
│   ├── derivative.js            Langkah aturan pecahan
│   ├── differential.js          Solver separabel/linear
│   └── linear-algebra.js        Determinan, invers, sistem, perkalian
├── js/pages/
│   ├── integral.js             DOM integral
│   ├── differentiation.js      DOM turunan
│   ├── differential.js         DOM persamaan diferensial
│   └── linear-algebra.js       DOM aljabar linear
├── tests/                      Uji unit Node
├── docs/audit.md               Audit dan refactoring
├── legacy/script.original.js   Salinan asli sebelum refactoring
├── README.md                   Dokumentasi
├── LICENSE                     Lisensi MIT
└── package.json
```

## Perubahan refactoring

- `script.js` (1.764 baris) dipecah menjadi modul inti dan halaman.
- `style.css` dipindah ke `css/`.
- HTML memuat modul ES dan tombol berbasis listener, bukan `onclick` global.
- Penambahan komentar duplikat dibersihkan.
- Ditambahkan `docs/audit.md` untuk jejak inventaris, perubahan, dan verifikasi.
- Kode asli dipertahankan di `legacy/script.original.js`.
- Penanganan halaman yang tidak relevan tetap aman: inisialisasi hanya berjalan
  bila elemen DOM yang dibutuhkan ada.

## Keterbatasan

- mathjs/MathJax dimuat dari CDN; butuh koneksi internet saat dibuka.
- Solver simbolik mini tidak mengintegrasikan fungsi apa pun; hanya fungsi
  polinomial, trigonometri, eksponensial, logaritma, dan bentuk yang dapat
  diuraikan oleh modul.
- Aljabar linear maksimal 6×6; input memakai angka/frasa matematis sederhana.
- Aplikasi ini alat edukasi, bukan alat pengganti software komputasi resmi.

## Lisensi

MIT. Lihat `LICENSE`.
