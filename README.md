# FairEdu Auditor — Frontend Web SPA (`fairedu-web`)

Antarmuka web operasional berbasis **React + Vite + TypeScript + Tailwind CSS** untuk portal pendampingan mahasiswa Semester 1 dan evaluasi pemerataan model AI (**FairEdu Auditor v2.0**). Repositori ini terpisah dari repositori Backend REST API (`IslamicRepo`).

## Fitur Utama & RBAC 3 Tingkat

- **Dosen Wali (`staff`):** Isolasi data per akun (hanya melihat kasus miliknya), formulir penilaian anonim 10 fitur Semester 1 dengan grafik kontribusi faktor pemicu, simulator *What-If*, catatan tindak lanjut berkala, dan pengajuan tiket koreksi data.
- **Admin Pengelola / Kaprodi (`manager_admin`):** Rekap beban pendampingan dosen wali, persetujuan tiket koreksi & edit input kasus (otomatis re-inferensi + rekam revisi), unggah massal CSV anonim, data master Unit/Prodi & Periode Akademik, manajemen akun `staff`, serta evaluasi performa & pemerataan model AI beserta ekspor laporan CSV/PDF.
- **Admin Sistem (`system_admin`):** Manajemen penuh pengguna lintas 3 role, pengaturan identitas & logo portal persisten (`site_settings`), matriks role, log aktivitas sistem (*append-only*), serta halaman pemantauan integritas SHA-256 & basis data.

## Menjalankan Secara Lokal

1. Salin berkas environment:
   ```bash
   cp .env.example .env
   ```
   Sesuaikan `VITE_API_BASE_URL` menuju alamat backend FastAPI (default: `http://127.0.0.1:8000`).
2. Pasang dependensi & jalankan server pengembangan:
   ```bash
   npm install
   npm run dev
   ```
3. Build produksi & pemeriksaan TypeScript:
   ```bash
   npm run build
   ```

## Panduan Deployment Gratis (Vercel / Cloudflare Pages)

- **Vercel:** Hubungkan repositori `fairedu-web`, setel **Framework Preset** = `Vite`, **Build Command** = `npm run build`, **Output Directory** = `dist`, dan tambahkan Environment Variable `VITE_API_BASE_URL=https://<alamat-backend-hf-spaces>`. Routing SPA ditangani oleh `vercel.json`.
- **Cloudflare Pages:** Setel **Build command** = `npm run build` dan **Build output directory** = `dist`. Routing SPA ditangani oleh `public/_redirects`.
