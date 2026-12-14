# ⚖️ FairEdu Auditor

**Audit dan Mitigasi Bias Algoritma Prediksi Risiko Dropout Mahasiswa Berbasis Prinsip Etika Islam**

Prototipe tugas besar ICT dan Islam — Teknik Informatika, UIN Sunan Gunung Djati Bandung.

## Latar belakang

Model prediksi risiko dropout dapat membantu pihak akademik mengidentifikasi mahasiswa yang membutuhkan pendampingan. Namun, performa prediksi yang tinggi tidak menjamin keadilan antarkelompok. FairEdu Auditor menggabungkan prediksi, audit fairness, mitigasi bias, penjelasan SHAP, dan gerbang etika untuk mendukung pengawasan manusia.

## Fitur

- Beranda dan ringkasan performa model.
- Analisis risiko mahasiswa dan penjelasan SHAP.
- Audit keadilan berdasarkan gender pada dataset penelitian.
- Simulasi sebelum dan sesudah mitigasi bias.
- Gerbang etika yang menonaktifkan rekomendasi otomatis ketika kriteria tidak terpenuhi.
- Riwayat analisis, peninjauan keputusan manusia, dan audit log.

## Dataset

Dataset [Predict Students' Dropout and Academic Success](https://doi.org/10.24432/C5MC89), UCI Machine Learning Repository, ID 697, lisensi CC BY 4.0. Data berasal dari institusi pendidikan tinggi di Portugal, bukan Indonesia.

Dari 4.424 observasi, 794 berlabel Enrolled dikeluarkan untuk eksperimen klasifikasi biner. Tersisa 3.630 observasi: 1.421 Dropout (kelas 1) dan 2.209 Graduate (kelas 0). Pembagian data train/validation/test adalah 2.541/544/545 dengan stratifikasi target dan gender serta seed 42. Gender digunakan untuk audit dan mitigasi, bukan sebagai fitur inferensi.

## Metodologi

1. Preprocessing dan pembagian dataset.
2. Pelatihan baseline LightGBM.
3. Mitigasi preprocessing dengan Reweighing.
4. Mitigasi dengan Fairlearn GridSearch dan TruePositiveRateParity.
5. Pemilihan kandidat berdasarkan validation set.
6. Evaluasi test set, fairness, bootstrap 95% CI (1.000 iterasi), dan konsistensi inferensi.
7. Penjelasan prediksi menggunakan TreeSHAP.

## Hasil eksperimen

### Data pengujian

| Metrik | Baseline | Reweighing | GridSearch |
|---|---:|---:|---:|
| Accuracy | 0.8899 | 0.9028 | 0.8899 |
| Precision | 0.8883 | 0.9124 | 0.8883 |
| Recall | 0.8216 | 0.8310 | 0.8216 |
| F1 | 0.8537 | 0.8698 | 0.8537 |
| ROC AUC | 0.9335 | 0.9339 | 0.9340 |
| Demographic Parity Difference | 0.2927 | 0.2767 | 0.2764 |
| Disparate Impact | 0.4709 | 0.4849 | 0.4905 |
| Equal Opportunity Difference (TPR gap) | 0.1077 | 0.0704 | 0.1077 |
| FPR Difference | 0.1044 | 0.0924 | 0.0723 |
| Equalized Odds Difference | 0.1077 | 0.0924 | 0.1077 |

GridSearch dipilih sebagai kandidat eksperimen berdasarkan TPR gap validation terkecil (0.1336), dengan recall 0.7418 dan penurunan TPR maksimum 0.0286. Seluruh kandidat gagal memenuhi gerbang etika pada validation set. GridSearch juga gagal memenuhi batas TPR gap pada test set. Reweighing tidak dipilih ulang berdasarkan test set untuk menghindari bias seleksi.

**Status akhir: FAIL — MANUAL_REVIEW_ONLY.** Prediksi hanya untuk demonstrasi; rekomendasi otomatis dinonaktifkan.

## Integrasi etika Islam

| Prinsip | Operasionalisasi dalam prototipe |
|---|---|
| Al-'Adl dan Al-Musawah | TPR gap maksimal 0.08; QS. An-Nisa: 135 dan QS. Al-Maidah: 8 |
| Hifz al-Mal | Recall minimal 0.70 sebagai upaya mengurangi mahasiswa berisiko yang terlewat dalam pendampingan |
| La Dharar wa La Dhirar | Penurunan TPR tiap kelompok terhadap baseline maksimal 0.05 |
| Akuntabilitas | Penjelasan SHAP, konsistensi inferensi, keputusan manusia, dan audit log |

Ambang numerik merupakan kebijakan eksperimen proyek, bukan ketentuan angka dalam syariat. Skor SHAP bukan bukti kausalitas. Sistem tidak memberikan keputusan akademik otomatis.

## Arsitektur

```mermaid
flowchart TD
    U[Pengguna] --> S[Streamlit]
    S --> F[FastAPI]
    F --> M[LightGBM dan SHAP]
    F --> A[Audit fairness dan gerbang etika]
    F --> D[(SQLite)]
```

Teknologi: Python, Streamlit, FastAPI, Uvicorn, SQLAlchemy, SQLite, LightGBM, Fairlearn, SHAP, Pandas, NumPy, scikit-learn, Joblib.

## Struktur proyek

```text
FairEdu-Backup/
├── .streamlit/config.toml
├── artifacts/
│   ├── active_model.joblib
│   ├── baseline_model.joblib
│   ├── audit_metrics.json
│   ├── comparison_samples.json
│   └── requirements-ml.txt
├── backend/
│   ├── __init__.py
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   └── ai_service.py
├── app.py
├── test_model.py
├── requirements.txt
├── start.bat
├── .gitignore
└── README.md
```

Database `fairedu.db` dibuat otomatis saat backend dijalankan dan tidak disertakan dalam repository.

## Instalasi (Windows PowerShell)

Buka terminal pada folder proyek. Gunakan versi Python yang kompatibel dengan dependensi model (lingkungan pengembangan lokal menggunakan Python 3.12).

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --timeout 300 --retries 10 -r requirements.txt
```

Jalankan backend pada terminal pertama:

```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Setelah startup selesai, buka terminal kedua, aktifkan environment, lalu jalankan frontend:

```powershell
.\.venv\Scripts\Activate.ps1
python -m streamlit run app.py
```

Alternatif Windows: jalankan `start.bat` setelah instalasi. Jika backend belum siap, tunggu startup selesai lalu muat ulang frontend.

- Website: http://localhost:8501
- Swagger: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/health

## Endpoint API

| Metode | Endpoint | Fungsi |
|---|---|---|
| GET | `/health` | Status layanan |
| POST | `/api/v1/assess` | Prediksi dan penyimpanan analisis |
| GET | `/api/v1/assessments` | Riwayat analisis |
| PATCH | `/api/v1/assessments/{case_code}/decision` | Simpan keputusan manusia |
| GET | `/api/v1/audit/summary` | Ringkasan audit |
| GET | `/api/v1/audit/compare` | Contoh perbandingan |
| POST | `/api/v1/audit/evaluate` | Meninjau hasil audit tersimpan dan mencatat log |
| GET | `/api/v1/audit/logs` | Riwayat audit |

Endpoint evaluasi tidak melatih ulang model atau menghitung ulang fairness dari dataset.

## Pengujian

Gunakan data sintetis. Uji prediksi, SHAP, penyimpanan riwayat, penolakan kode duplikat dan input tidak valid, pembaruan keputusan manusia, pencatatan audit, serta persistensi setelah restart. Pastikan rekomendasi otomatis tetap null ketika gerbang etika gagal.

## Keterbatasan dan privasi

- Dataset Portugal belum membuktikan validitas model untuk mahasiswa Indonesia.
- Fitur akademik semester pertama membatasi waktu penggunaan prediksi.
- Audit hanya mencakup gender yang tersedia pada dataset; tidak membuktikan keadilan menyeluruh.
- API lokal belum memiliki autentikasi dan audit log belum tahan manipulasi.
- Jangan memasukkan identitas atau data mahasiswa nyata. Jangan memublikasikan database lokal.
- Gunakan artefak Joblib hanya dari sumber tepercaya. Periksa izin distribusi dan privasi contoh data sebelum memublikasikannya.
- Prototipe bukan sistem siap produksi dan tidak boleh digunakan sebagai dasar tunggal keputusan akademik.

## Tim pengembang

- Aura Ghifarani — AI dan Fairness Engine.
- [Nama anggota kedua] — Website dan integrasi sistem.

## Transparansi penggunaan AI generatif

ChatGPT digunakan untuk membantu pengembangan kode, debugging, dan penyusunan dokumentasi. Tim bertanggung jawab memeriksa kode, hasil eksperimen, dan kesesuaian laporan dengan pekerjaan aktual.

## Referensi

- UCI Machine Learning Repository, Predict Students' Dropout and Academic Success, DOI: 10.24432/C5MC89.
- Dokumentasi [LightGBM](https://lightgbm.readthedocs.io/), [Fairlearn](https://fairlearn.org/), dan [SHAP](https://shap.readthedocs.io/).
- Al-Qur'an, QS. An-Nisa: 135 dan QS. Al-Maidah: 8.
