# FairEdu Auditor — Frontend Web SPA (`fairedu-web`)

Antarmuka web operasional berbasis **React + Vite + TypeScript + Tailwind CSS** untuk portal deteksi dini risiko akademik mahasiswa Semester 1 dan evaluasi pemerataan model AI (**FairEdu Auditor v2.0**).

Repositori ini merupakan lapisan Frontend Web SPA yang terpisah dari repositori Backend REST API & ML Engine (`fair-edu-model`).

---

## Tautan Live & Terkait

- **Aplikasi Web Live (Vercel):** https://fairedu-auditor.vercel.app
- **Backend REST API Live (Vercel `sin1`):** https://fairedu-auditor-api.vercel.app
- **Repositori Backend & ML (`fair-edu-model`):** https://github.com/MuhammadFauzanL/fair-edu-model
- **Desain & Prototype Interaktif Figma:** https://www.figma.com/design/s2roVxtlfyx7IIomPdXa6t/FairEdu?node-id=10008-241

---

## Tech Stack

- **Framework & Bahasa:** React 19, TypeScript 5.8, Vite 6
- **Styling & Tipografi:** Tailwind CSS 4, font **Poppins**
- **Routing & Visualisasi:** React Router 7 (`React.lazy` + `Suspense` code splitting untuk halaman admin/audit), Recharts, Lucide Icons + custom SVG icons
- **Komunikasi API:** REST JSON + JWT Bearer Token (`src/lib/api.ts`), cache in-memory untuk skema fitur (`/api/v1/schema`), dan sinkronisasi notifikasi real-time berbasis aktivitas akun

---

## Fitur Utama & RBAC 3 Tingkat

1. **Dosen Wali (`staff`):**
   - Isolasi data per akun (hanya melihat & memproses kasus miliknya sendiri).
   - Formulir penilaian anonim 10 fitur Semester 1 (tanpa PII/Gender, dukungan desimal koma/titik, tooltip penjelasan skala, pemilihan 12 Program Studi, kode kasus otomatis).
   - Grafik faktor utama pendorong/penurun risiko (*TreeSHAP*), penguncian keputusan awal setelah disimpan, **Simulator Intervensi (*What-If*)**, timeline tindak lanjut kasus, notifikasi aktivitas lonceng (WIB), dan tombol **Ajukan Koreksi Data** di halaman Detail Kasus.
2. **Admin Pengelola / Kaprodi (`manager_admin`):**
   - Seluruh fitur operasional ditambah rekap beban pendampingan per dosen wali, menu antrean **Ajuan Koreksi**, edit 10 input kasus (otomatis re-inferensi + pencatatan riwayat revisi), unggah massal CSV anonim, ekspor laporan CSV/PDF, Data Master (12 Program Studi & Periode Akademik), Manajemen Akun Dosen Wali + tiket lupa sandi, serta **Evaluasi & Dampak Mitigasi Model AI**.
3. **Admin Sistem (`system_admin`):**
   - Akses penuh ditambah Manajemen Akun lintas 3 role, **Identitas & Tampilan Portal** (ubah nama, warna primer, unggah logo persisten), Matriks Role & Hak Akses, Log Aktivitas Sistem (*append-only*), serta halaman Kesehatan & Integritas Sistem (status DB & SHA-256 artefak ML).

---

## Struktur Direktori (`src/`)

```text
fairedu-web/
├── index.html
├── .env.example                 # Template VITE_API_BASE_URL
├── vercel.json                  # SPA fallback rewrite untuk Vercel
├── public/_redirects            # SPA fallback opsional untuk Cloudflare Pages
├── src/
│   ├── App.tsx                  # Definisi rute, RBAC route guards, & lazy loading
│   ├── layouts/AppLayout.tsx    # Shell sidebar dinamis per role + topbar + jam WIB
│   ├── context/                 # AuthContext, BrandingContext, ToastContext
│   ├── components/              # FeatureFormSections, NotificationBell, AuthSplitLayout, RouteGuards, ui, icons
│   ├── lib/                     # api.ts, format.ts, notifications.ts
│   ├── types/api.ts             # Kontrak tipe TypeScript respons backend
│   └── pages/
│       ├── auth/                # LoginPage, ForgotPasswordPage, ForceChangePasswordPage
│       ├── admin/               # AdminBrandingPage, AdminRolesPage, AdminActivityLogsPage, AdminSystemHealthPage
│       └── *.tsx                # Dashboard, NewCase, CasesList, CaseDetail, Simulator, Audit, Master, Users, Reports, Profile
└── package.json
```

---

## Prasyarat & Menjalankan Secara Lokal

- **Prasyarat:** `Node.js >= 20` dan `npm >= 10`.
- Pastikan backend FastAPI sudah berjalan lokal di `http://127.0.0.1:8000` (atau arahkan ke URL backend live).

1. **Salin berkas environment:**
   ```bash
   cp .env.example .env
   ```
   *(Windows PowerShell: `Copy-Item .env.example .env`)*
   Sesuaikan `VITE_API_BASE_URL` di `.env`:
   - Lokal: `VITE_API_BASE_URL=http://127.0.0.1:8000`
   - Produksi live: `VITE_API_BASE_URL=https://fairedu-auditor-api.vercel.app`

2. **Pasang dependensi & jalankan server pengembangan:**
   ```bash
   npm install
   npm run dev
   ```
   Aplikasi akan berjalan di `http://localhost:5173`.

3. **Pemeriksaan TypeScript & Build Produksi:**
   ```bash
   npx tsc --noEmit
   npm run build
   npm run preview
   ```

---

## Akun Demo (3 Role)

| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin Sistem (`system_admin`)** | `sysadmin` | `SysAdmin123!` |
| **Admin Pengelola / Kaprodi (`manager_admin`)** | `kaprodi_if` | `Kaprodi123!` |
| **Dosen Wali 1 (`staff`)** | `dosen_andi` | `Dosen123!` |
| **Dosen Wali 2 (`staff`)** | `dosen_budi` | `Dosen123!` |

---

## Panduan Deployment Produksi (Vercel)

1. Import repositori `fairedu-web` ke Vercel dengan pengaturan:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Tambahkan Environment Variable di Vercel Project Settings:
   - `VITE_API_BASE_URL=https://fairedu-auditor-api.vercel.app`
3. Routing SPA (`/dashboard`, `/cases/:caseCode`, dll.) ditangani otomatis oleh `vercel.json`.
