# FairEdu Auditor — Antarmuka Web (`fairedu-web`)

Repositori ini berisi aplikasi web frontend untuk **FairEdu Auditor**, portal deteksi dini risiko akademik mahasiswa Semester 1 sekaligus tampilan evaluasi pemerataan model AI. Proyek ini merupakan bagian dari Tugas Besar mata kuliah **ICT dan Islam** pada **Topik B: Sistem Audit dan Mitigasi Bias Algoritma pada Layanan Akademik**.

Seluruh logika API, autentikasi JWT, basis data, dan model machine learning berada pada repositori backend terpisah ([fair-edu-model](https://github.com/MuhammadFauzanL/fair-edu-model)).

---

## Tim Pengembang

Program Studi Teknik Informatika, Fakultas Sains dan Teknologi, UIN Sunan Gunung Djati Bandung.

| No | Nama Lengkap | Peran | Lingkup Tanggung Jawab |
| :--- | :--- | :--- | :--- |
| 1 | Muhammad Fauzan Lubada | Project Leader & Lead Software Engineer | Perancangan arsitektur sistem, pengembangan backend FastAPI dan pipeline ML, serta integrasi antarmuka web ke REST API. |
| 2 | Aura Ghifarani | AI & Fairness Engineer, Data Engineer & Quality Assurance | Pengembangan modul fairness dan data, pengujian fungsional *end-to-end*, validasi form, dan pengecekan isolasi hak akses. |
| 3 | Dione Raissa Ivana Matany | Sharia Compliance Analyst, UI/UX & Technical Writer | Penyelarasan prinsip etika Islam pada alur layanan, perancangan layar dan prototipe Figma, serta penyusunan laporan dan dokumentasi. |

---

## Tautan Proyek

- **Aplikasi Web Live (Frontend):** https://fairedu-auditor.vercel.app
- **Desain & Prototype Interaktif Figma:** https://www.figma.com/design/s2roVxtlfyx7IIomPdXa6t/FairEdu?node-id=10008-241
- **Backend REST API Live:** https://fairedu-auditor-api.vercel.app
- **Repositori Backend & ML (`fair-edu-model`):** https://github.com/MuhammadFauzanL/fair-edu-model

---

## Penerapan Prinsip Etika & Kontrol Akses di Antarmuka

Antarmuka web dirancang agar prinsip keadilan, penjagaan kehormatan/privasi (*Hifz al-Irdh*), amanah data, dan pencegahan mudarat (*La Dharar*) bekerja melalui batasan alur pengguna, bukan lewat tempelan label di layar:

- **Input Anonim Tanpa PII:** Formulir penilaian baru hanya menerima 10 indikator akademik dan administrasi Semester 1 tanpa kolom Nama, NIM, atau Gender. Kode kasus dibuat otomatis oleh sistem, dan fitur biner dikirim sesuai tipe skema backend.
- **Pemisahan Audiens per Peran:**
  - Dosen Wali (`staff`) bekerja di ruang operasional pendampingan yang bersih dari metrik statistik model maupun kode teknis developer.
  - Halaman evaluasi model, perbandingan metode mitigasi, dan riwayat audit hanya terbuka bagi Kaprodi / Penjaminan Mutu (`manager_admin`) dan Admin Sistem (`system_admin`).
- **Pendukung Keputusan Manusia (*Human-in-the-Loop*):** Skor risiko dan grafik faktor utama (*TreeSHAP*) ditampilkan sebagai bahan pertimbangan awal. Setelah keputusan pendampingan ditetapkan dan disimpan pada layar hasil, catatan dikunci dari klik ulang; koreksi data kasus oleh dosen wali diajukan lewat mekanisme permintaan koreksi di halaman detail kasus.
- **Tanpa Tautan Developer di Layar Pengguna:** Tautan Swagger/OpenAPI maupun rincian teknis internal sistem tidak dipajang di menu operasional pengguna biasa.

---

## Ruang Lingkup Halaman per Role

1. **Halaman Autentikasi Publik:** Masuk (`/login`), pengajuan lupa kata sandi berbasis tiket admin (`/forgot-password`), dan halaman wajib ganti sandi saat login pertama (`/force-change-password`).
2. **Dosen Wali (`staff`):**
   - Ringkasan beban kasus pribadi & notifikasi aktivitas berzona waktu WIB (`/dashboard`).
   - Penilaian kasus baru (`/cases/new`) dengan keterangan skala pada ikon bantuan, dukungan input desimal koma/titik, dan pilihan 12 program studi.
   - Daftar & detail kasus milik sendiri (`/cases`, `/cases/:caseCode`), catatan tindak lanjut konseling, serta tombol **Ajukan Koreksi Data**.
   - Simulator skenario *What-If* (`/simulator`) tanpa menyimpan ke basis data.
3. **Admin Pengelola / Kaprodi (`manager_admin`):**
   - Seluruh akses operasional ditambah pantauan rekap kasus lintas dosen wali.
   - Antrean persetujuan **Ajuan Koreksi** (`/correction-requests`), edit input kasus (yang otomatis memicu prediksi ulang dari backend), pengalihan pemilik kasus, unggah massal CSV anonim (`/cases/batch-upload`), dan ekspor laporan CSV/PDF (`/reports`).
   - Pengelolaan data master program studi (`/master/units`), periode akademik (`/master/periods`), akun dosen wali & tiket lupa sandi (`/users/staff`).
   - Panel **Evaluasi Model** (`/audit/model-evaluation`) dan **Dampak Mitigasi & Riwayat** (`/audit/mitigation-impact`).
4. **Admin Sistem (`system_admin`):**
   - Seluruh akses pengelola ditambah manajemen akun lintas 3 role (`/admin/users`), pengaturan nama/warna/logo portal (`/admin/branding`), matriks hak akses (`/admin/roles`), log aktivitas sistem (`/admin/activity-logs`), serta status database & integritas artefak ML (`/admin/system-health`).

---

## Arsitektur Dependensi & Integrasi API

### Dependensi Utama (`package.json`)

- **Inti UI & Bahasa:** `react` (`^19.1.0`), `react-dom` (`^19.1.0`), `typescript` (`~5.8.3`), `vite` (`^6.3.5`)
- **Styling & Tipografi:** `tailwindcss` (`^4.1.4`), `@tailwindcss/vite` (`^4.1.4`), font **Poppins**
- **Navigasi & Visualisasi:** `react-router-dom` (`^7.6.0`, dilengkapi `React.lazy` untuk memecah bundel halaman admin/audit), `recharts` (`^2.15.3`), `lucide-react` (`^0.511.0`)

### Komunikasi dengan Backend REST API

- Seluruh permintaan HTTP dipusatkan di `src/lib/api.ts` mengarah ke `VITE_API_BASE_URL` dengan header `Authorization: Bearer <token>`.
- Halaman dilindungi oleh komponen *route guard* (`src/components/RouteGuards.tsx`) agar pengguna dengan hak akses tidak sesuai langsung diarahkan ke `/403`, serta memaksa pengalihan ke `/force-change-password` apabila flag ganti sandi aktif.
- Skema fitur dari `GET /api/v1/schema` di-cache di memori agar perpindahan antara halaman Penilaian Kasus dan Simulator berlangsung cepat, dan pesan error validasi `HTTP 422` dipetakan langsung ke masing-masing kolom input.
- Kelompok endpoint yang dikonsumsi meliputi `/api/v1/settings/branding`, `/api/v1/auth/*`, `/api/v1/profile/*`, `/api/v1/dashboard/summary`, `/api/v1/assess*`, `/api/v1/assessments*`, `/api/v1/correction-requests`, `/api/v1/manage/*`, `/api/v1/master/*`, `/api/v1/audit/*`, `/api/v1/reports/export`, dan `/api/v1/admin/*` (rincian skema lengkap tersedia pada repositori `fair-edu-model`).

---

## Struktur Direktori

```text
fairedu-web/
├── index.html                   # Dokumen utama & pemuatan font Poppins
├── .env.example                 # Template VITE_API_BASE_URL
├── vercel.json                  # Aturan rewrite SPA untuk Vercel
├── public/_redirects            # Aturan fallback opsional untuk Cloudflare Pages
├── src/
│   ├── App.tsx                  # Definisi rute, route guards per role, & lazy loading
│   ├── layouts/AppLayout.tsx    # Kerangka sidebar dinamis per role, topbar, & jam WIB
│   ├── context/                 # AuthContext, BrandingContext, ToastContext
│   ├── components/              # FeatureFormSections, NotificationBell, AuthSplitLayout, RouteGuards, ui, icons
│   ├── lib/                     # api.ts, format.ts, notifications.ts
│   ├── types/api.ts             # Definisi tipe TypeScript kontrak JSON backend
│   └── pages/
│       ├── auth/                # LoginPage, ForgotPasswordPage, ForceChangePasswordPage
│       ├── admin/               # AdminBrandingPage, AdminRolesPage, AdminActivityLogsPage, AdminSystemHealthPage
│       └── *.tsx                # Dashboard, NewCase, CasesList, CaseDetail, Simulator, Audit, Master, Users, Reports, Profile
└── package.json
```

---

## Instalasi Lokal & Build

### Prasyarat

- **Node.js `>= 20`** dan **`npm >= 10`**
- Server backend FastAPI berjalan di `http://127.0.0.1:8000` (atau menggunakan URL API produksi).

### Langkah Menjalankan

1. **Salin dan sesuaikan berkas environment:**
   - Linux / macOS:
     ```bash
     cp .env.example .env
     ```
   - Windows PowerShell:
     ```powershell
     Copy-Item .env.example .env
     ```
   Atur `VITE_API_BASE_URL` di `.env`:
   - Backend lokal: `VITE_API_BASE_URL=http://127.0.0.1:8000`
   - Backend produksi: `VITE_API_BASE_URL=https://fairedu-auditor-api.vercel.app`

2. **Pasang dependensi dan jalankan server pengembangan:**
   ```bash
   npm install
   npm run dev
   ```
   Buka `http://localhost:5173` di browser.

3. **Pemeriksaan tipe TypeScript dan build produksi:**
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

## Deployment Produksi (Vercel)

1. Import repositori `fairedu-web` ke Vercel dengan pengaturan:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Tambahkan Environment Variable di pengaturan proyek Vercel:
   - `VITE_API_BASE_URL=https://fairedu-auditor-api.vercel.app`
3. Routing sisi klien (seperti `/dashboard` atau `/cases/:caseCode`) diteruskan otomatis ke `index.html` melalui `vercel.json`.

---

## Keterbatasan & Pernyataan Penggunaan AI

1. **Fungsi Alat Bantu:** Seluruh prediksi dan visualisasi faktor risiko di antarmuka ini berasal dari model prototipe yang dilatih pada dataset Portugal (UCI ID 697) dan berstatus tinjauan manual wajib. Hasil pada layar dimaksudkan untuk membantu prioritas pendampingan dosen wali, bukan keputusan kelulusan atau penetapan sanksi otomatis.
2. **Deklarasi Transparansi Penggunaan AI (Pasal 7.2 Panduan Tugas Besar):** Asisten AI generatif dimanfaatkan sebagai alat bantu dalam penyusunan komponen React, penataan style Tailwind CSS, pemetaan tipe TypeScript, dan perapian dokumentasi. Alur antarmuka, kesesuaian dengan prototipe Figma, serta pengujian fungsional peran diperiksa dan diverifikasi oleh tim pengembang.
