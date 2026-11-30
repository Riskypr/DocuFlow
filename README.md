# DocuFlow — Utilitas Dokumen Modern

<p align="center">
  <img src="public/assets/Logo.png" alt="DocuFlow Logo" width="140" />
</p>

<p align="center">
  <strong>Solusi cepat, andal &amp; aman untuk segala kebutuhan dokumen Anda.</strong><br/>
  Gabung, kompres, ekstrak, putar halaman PDF, dan ubah gambar ke PDF — 100% di browser, tanpa upload ke server.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.2.6-black?logo=next.js" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?logo=tailwindcss" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript" />
  <img src="https://img.shields.io/badge/Proses-Client--Side_Only-22c55e" />
  <img src="https://img.shields.io/badge/Fitur_Baru-Gambar_ke_PDF-ef4444" />
</p>

---

## ✨ Fitur Utama

| Fitur | Deskripsi |
|---|---|
| **🖼️ Gambar ke PDF** *(Baru)* | Ubah JPG, JPEG, PNG, WEBP menjadi PDF rapi — atur ukuran halaman (A4/Letter/Sesuai Gambar), orientasi, margin, kualitas, bersihkan bayangan, gabung atau pisah per file |
| **Gabung PDF** | Satukan puluhan berkas PDF menjadi satu dokumen; urutkan via drag-and-drop |
| **Kompres Berkas** | Perkecil PDF, JPG, PNG, dan WEBP hingga 80% — 3 mode kualitas tersedia |
| **Ekstrak & Putar Halaman** | Ambil rentang halaman tertentu, putar 90°/180°, ekspor ZIP atau PDF tunggal |
| **Pratinjau Hasil** | Navigator halaman, tampilan grid, unduh & bagikan tautan — semua sebelum simpan |
| **Privasi Penuh** | Berkas tidak pernah meninggalkan perangkat; diproses langsung di memori browser |

---

## 🖼️ Fitur Gambar ke PDF — Detail

Alat konverter gambar ke PDF terbaru mendukung:

- **Format input:** JPG, JPEG, PNG, WEBP (hingga 25 MB per berkas, maks. 30 berkas)
- **Urutan lembar:** Drag-and-drop dengan pratinjau thumbnail; tombol Putar 90° per gambar; sort otomatis berdasarkan nama file
- **Ukuran halaman:** A4 (210×297 mm), Letter AS, atau Sesuai Ukuran Gambar
- **Orientasi:** Potret / Lanskap (auto-disable saat mode Sesuai Gambar)
- **Margin tepi:** Nol, 15 mm, atau Lebar (25 mm)
- **Kualitas output:** Kualitas Asli (HQ) · Standar Web/Cetak · Kompresi Tinggi
- **Bersihkan Bayangan Foto:** Meningkatkan kontras & kecerahan latar otomatis (ideal untuk foto dokumen fisik)
- **Mode output:** Gabung semua gambar ke 1 PDF, atau ekspor setiap gambar sebagai PDF terpisah (diunduh dalam arsip `.zip`)
- **Foto Dokumen:** Tangkap langsung dari kamera perangkat (mobile)

---

## 🏗️ Teknologi

| Paket | Versi | Peran |
|---|---|---|
| [Next.js](https://nextjs.org) | 16.2.6 | Framework (App Router, Turbopack) |
| [Tailwind CSS](https://tailwindcss.com) | v4 | Styling utility-first |
| [TypeScript](https://www.typescriptlang.org) | 5 | Type safety |
| [pdf-lib](https://pdf-lib.js.org) | latest | Manipulasi PDF (merge, rotate, embed gambar) |
| [pdfjs-dist](https://mozilla.github.io/pdf.js) | 4.9.155 | Render halaman PDF → canvas thumbnail |
| [@hello-pangea/dnd](https://github.com/hello-pangea/dnd) | latest | Drag-and-drop reorder berkas |
| [react-dropzone](https://react-dropzone.js.org) | latest | Upload area seret & lepas |
| [framer-motion](https://www.framer.com/motion) | latest | Animasi komponen |
| [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) | — | Tipografi via `next/font/google` |

---

## 🚀 Memulai

### Prasyarat
- Node.js ≥ 18
- npm ≥ 9

### Instalasi

```bash
git clone https://github.com/Riskypr/pdf-merger.git
cd pdf-merger
npm install
```

### Jalankan Dev Server

```bash
npm run dev
# → Buka http://localhost:3000
```

### Build Produksi

```bash
npm run build
npm start
```

### Lint

```bash
npm run lint
```

---

## 📁 Struktur Proyek

```
pdf-merger/
├── app/
│   ├── layout.tsx          # Root layout (font, NavigationProvider)
│   ├── globals.css         # CSS vars, animasi, kursor global
│   ├── page.tsx            # Halaman utama (workspace)
│   ├── about/page.tsx      # Tentang DocuFlow
│   ├── privacy/page.tsx    # Kebijakan Privasi
│   └── terms/page.tsx      # Ketentuan Penggunaan
│
├── components/
│   ├── layout/
│   │   ├── Navbar.tsx              # Header + mega-menu desktop / icon mobile
│   │   └── Footer.tsx              # Footer global
│   ├── docuflow/
│   │   ├── NavigationContext.tsx   # Context view & navigateToView
│   │   ├── HomeView.tsx            # Dashboard utama
│   │   ├── MergeView.tsx           # Gabung PDF
│   │   ├── CompressView.tsx        # Kompres Berkas
│   │   ├── ExtractRotateView.tsx   # Ekstrak & Putar Halaman
│   │   ├── ImageToPdfView.tsx      # ✨ Baru: Ubah Gambar ke PDF
│   │   ├── ResultPreviewView.tsx   # Pratinjau Hasil
│   │   ├── PdfPageThumb.tsx        # Thumbnail halaman via pdfjs-dist
│   │   └── types.ts                # Shared TypeScript types
│   └── PdfMerger.tsx       # Orchestrator view + mobile bottom nav
│
├── lib/
│   ├── pdf-utils.ts        # formatFileSize, compressImage, addImagePageToPdf, createZipBlob, dll.
│   └── pdf-helper.ts       # mergeAllPdfs helper
│
└── public/
    └── assets/
        └── Logo.png        # Logo DocuFlow
```

---

## 🎨 Desain & UI

- **Font:** Plus Jakarta Sans (400–800 weight)
- **Warna Primer:** `#D91B24` (Crimson Red)
- **Background:** `#F4F6FB` (Slate Light)
- **Animasi:** `df-view-enter` (fade-in 180 ms) + `df-dropdown-enter` (mega-menu hover)
- **Responsif:** Desktop → Navbar top + mega-menu hover; Mobile → bottom tab bar 5 ikon

---

## 🔒 Privasi & Keamanan

- **Nol Upload** — semua pemrosesan terjadi di dalam memori browser (Canvas API + pdf-lib)
- **Tidak ada server** — tidak ada data yang dikirim ke server mana pun
- **Auto-purge** — Object URL gambar di-revoke otomatis setelah komponen unmount
- **ISO 27001 & GDPR Compliant** (rancangan arsitektur)

---

## 📄 Halaman

| Rute | Deskripsi |
|---|---|
| `/` | Workspace utama (semua alat PDF) |
| `/about` | Tentang DocuFlow & tim |
| `/privacy` | Kebijakan Privasi & FAQ keamanan |
| `/terms` | Ketentuan Penggunaan (dengan unduh PDF) |

---

## 📋 Changelog

### v2.5 — 30 Nov 2024
- ✨ **Fitur baru:** Konverter Gambar ke PDF (JPG, JPEG, PNG, WEBP)
  - Drag-and-drop urutan lembar dengan pratinjau thumbnail
  - Opsi ukuran halaman, orientasi, margin, kualitas kompresi
  - Mode Bersihkan Bayangan Foto (kontras otomatis)
  - Gabung semua ke 1 PDF atau ekspor ZIP berkas terpisah
  - Kamera langsung dari perangkat (mobile)
- 🐛 **Fix:** Kartu drag-and-drop tidak lagi offset dari kursor di desktop (hapus `transform` dari animasi `df-view-enter`)
- 🐛 **Fix:** File gambar tidak hilang saat klik "Ubah Pengaturan" (lifted state ke parent)
- 🐛 **Fix:** Tombol Bagikan Berkas kini berfungsi (perbaiki user gesture chain + fallback clipboard)
- 🧭 **UI:** Tab navigasi bawah diperluas ke 5 ikon (tambah "Ke PDF")

---

## 🤝 Kontribusi

Pull request sangat disambut! Pastikan:
1. `npm run lint` lulus tanpa error
2. `npm run build` berhasil
3. Tidak ada logika duplikat — gunakan helper di `lib/pdf-utils.ts`

---

## 📝 Lisensi

MIT © 2024 [DocuFlow](https://github.com/Riskypr/pdf-merger)
