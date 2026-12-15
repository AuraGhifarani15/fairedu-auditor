import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Download, FileUp, Loader2 } from "lucide-react";
import { apiDownloadFile, apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { AcademicPeriod, AcademicUnit, User } from "../types/api";
import { ErrorAlert, LoadingBlock } from "../components/ui";

interface BatchUploadResult {
  created_count: number;
  high_risk_count: number;
  case_codes: string[];
}

export function BatchUploadPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [units, setUnits] = useState<AcademicUnit[]>([]);
  const [periods, setPeriods] = useState<AcademicPeriod[]>([]);
  const [staffUsers, setStaffUsers] = useState<User[]>([]);

  const [unitId, setUnitId] = useState<string>("");
  const [periodId, setPeriodId] = useState<string>("");
  const [assignedToId, setAssignedToId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loadingInit, setLoadingInit] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchUploadResult | null>(null);

  useEffect(() => {
    const loadRefs = async () => {
      try {
        const staffUrl =
          user?.role === "system_admin"
            ? "/api/v1/admin/users?role=staff&is_active=true"
            : "/api/v1/manage/staff";
        const [u, p, s] = await Promise.all([
          apiRequest<AcademicUnit[]>("/api/v1/master/units?active_only=true"),
          apiRequest<AcademicPeriod[]>("/api/v1/master/periods"),
          apiRequest<User[]>(staffUrl),
        ]);
        setUnits(u);
        setPeriods(p);
        setStaffUsers(s.filter((item) => item.is_active));
        const activePeriod = p.find((x) => x.is_active)?.id ?? p[0]?.id;
        if (activePeriod) setPeriodId(String(activePeriod));
        if (u[0]) setUnitId(String(u[0].id));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat data referensi.");
      } finally {
        setLoadingInit(false);
      }
    };
    void loadRefs();
  }, [user?.role]);

  const handleDownloadTemplate = async () => {
    setError(null);
    try {
      await apiDownloadFile(
        "/api/v1/manage/assessments/batch-template",
        "template_penilaian_massal.csv",
      );
      toast.info("Template CSV Diunduh", "Berkas template_penilaian_massal.csv siap diisi.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunduh template CSV.");
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Pilih berkas CSV terlebih dahulu.");
      return;
    }
    setError(null);
    setResult(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (unitId) formData.append("unit_id", unitId);
      if (periodId) formData.append("period_id", periodId);
      if (assignedToId) formData.append("assigned_to_user_id", assignedToId);

      const res = await apiRequest<BatchUploadResult>(
        "/api/v1/manage/assessments/batch-csv",
        {
          method: "POST",
          body: formData,
          isFormData: true,
        },
      );
      setResult(res);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success(
        "Unggah Massal Berhasil",
        `${res.created_count} kasus berhasil dinilai dan disimpan.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses berkas CSV.");
    } finally {
      setUploading(false);
    }
  };

  if (loadingInit) return <LoadingBlock label="Menyiapkan halaman unggah massal..." />;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Unggah Penilaian Massal (CSV Anonim)</h1>
          <p className="text-xs text-slate-500 mt-1">
            Unggah hingga 500 profil Semester 1 sekaligus. Sistem menolak otomatis berkas yang memuat kolom identitas pribadi atau atribut jenis kelamin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleDownloadTemplate()}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Unduh Template CSV
        </button>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <form
        onSubmit={handleUpload}
        className="bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Program Studi / Unit
            </label>
            <select
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Periode Akademik
            </label>
            <select
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tugaskan ke Dosen Wali
            </label>
            <select
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="">Akun Saya ({user?.full_name})</option>
              {staffUsers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.unit_code || "-"})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Pilih Berkas CSV (UTF-8, tepat 10 kolom fitur Semester 1)
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
          />
        </div>

        <button
          type="submit"
          disabled={uploading}
          style={{ backgroundColor: "var(--brand-primary)" }}
          className="px-5 py-2.5 rounded-xl text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FileUp className="w-4 h-4" />
          )}
          Validasi & Jalankan Penilaian Massal
        </button>
      </form>

      {result && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-semibold text-sm text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Penilaian Massal Berhasil Disimpan
          </div>
          <p>
            Sebanyak <strong>{result.created_count}</strong> kasus berhasil dinilai, termasuk{" "}
            <strong>{result.high_risk_count}</strong> kasus prioritas pendampingan.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {result.case_codes.slice(0, 10).map((code) => (
              <Link
                key={code}
                to={`/cases/${code}`}
                className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 font-semibold text-emerald-700 hover:underline"
              >
                {code}
              </Link>
            ))}
          </div>
          <div>
            <Link to="/cases" className="font-semibold underline">
              Buka Daftar Kasus →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
