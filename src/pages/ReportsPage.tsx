import { useEffect, useState } from "react";
import { Download, FileBarChart, FileSpreadsheet } from "lucide-react";
import { apiDownloadFile, apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import type { AcademicPeriod, AcademicUnit } from "../types/api";
import { ErrorAlert, LoadingBlock } from "../components/ui";

export function ReportsPage() {
  const toast = useToast();
  const [units, setUnits] = useState<AcademicUnit[]>([]);
  const [periods, setPeriods] = useState<AcademicPeriod[]>([]);
  const [unitId, setUnitId] = useState("");
  const [periodId, setPeriodId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<AcademicUnit[]>("/api/v1/master/units"),
      apiRequest<AcademicPeriod[]>("/api/v1/master/periods"),
    ])
      .then(([u, p]) => {
        setUnits(u);
        setPeriods(p);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Gagal memuat filter laporan."))
      .finally(() => setLoading(false));
  }, []);

  const handleExport = async (
    type: "assessments" | "audit",
    format: "csv" | "pdf",
  ) => {
    setError(null);
    const key = `${type}-${format}`;
    setBusyKey(key);
    try {
      const params = new URLSearchParams({ type, format });
      if (type === "assessments") {
        if (unitId) params.set("unit_id", unitId);
        if (periodId) params.set("period_id", periodId);
      }
      const ext = format;
      const fname =
        type === "assessments"
          ? `rekap_pendampingan_mahasiswa.${ext}`
          : `ringkasan_evaluasi_model.${ext}`;
      await apiDownloadFile(`/api/v1/reports/export?${params.toString()}`, fname);
      toast.success("Laporan Diunduh", `Berkas ${fname} berhasil disiapkan.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengekspor laporan.");
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) return <LoadingBlock label="Menyiapkan pusat ekspor laporan..." />;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5">
        <h1 className="text-lg font-bold text-slate-800">Pusat Ekspor Laporan</h1>
        <p className="text-xs text-slate-500 mt-1">
          Unduh rekap pendampingan anonim maupun ringkasan evaluasi model dalam format CSV atau PDF siap rapat program studi.
        </p>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-3">
        <h2 className="text-xs font-semibold text-slate-700">Filter Laporan Pendampingan</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
          >
            <option value="">Semua Program Studi / Unit</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.code} — {u.name}
              </option>
            ))}
          </select>
          <select
            value={periodId}
            onChange={(e) => setPeriodId(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
          >
            <option value="">Semua Periode Akademik</option>
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-800 pt-1">
              Rekap Pendampingan Mahasiswa (Anonim)
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Memuat kode kasus, unit, periode, dosen wali penanggung jawab, estimasi risiko, serta keputusan pendampingan (tanpa PII dan tanpa Gender).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void handleExport("assessments", "csv")}
              className="flex-1 py-2 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh CSV
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void handleExport("assessments", "pdf")}
              style={{ backgroundColor: "var(--brand-primary)" }}
              className="flex-1 py-2 px-3 rounded-xl text-white text-xs font-semibold hover:opacity-95 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh PDF
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <FileBarChart className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-800 pt-1">
              Ringkasan Evaluasi & Audit Model
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Memuat metrik performa model aktif serta perbandingan 3 metode mitigasi beserta selisih deteksi antar-gender pada data uji.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void handleExport("audit", "csv")}
              className="flex-1 py-2 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh CSV
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void handleExport("audit", "pdf")}
              style={{ backgroundColor: "var(--brand-primary)" }}
              className="flex-1 py-2 px-3 rounded-xl text-white text-xs font-semibold hover:opacity-95 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
