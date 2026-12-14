import { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  ClipboardCheck,
  Scale,
  Target,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import { formatModelNameLabel, formatPct } from "../lib/format";
import type { AuditSummary } from "../types/api";
import {
  ErrorAlert,
  InfoBanner,
  KpiCard,
  LoadingBlock,
  StatusBadge,
} from "../components/ui";

export function ModelEvaluationPage() {
  const toast = useToast();
  const [summary, setSummary] = useState<AuditSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"methods" | "subgroups">("methods");
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    apiRequest<AuditSummary>("/api/v1/audit/summary")
      .then(setSummary)
      .catch((err) => setError(err instanceof Error ? err.message : "Gagal memuat evaluasi model."))
      .finally(() => setLoading(false));
  }, []);

  const handleRecordAudit = async () => {
    setError(null);
    setRecording(true);
    try {
      const res = await apiRequest<{ message: string }>("/api/v1/audit/evaluate", {
        method: "POST",
      });
      toast.success("Peninjauan Evaluasi Tercatat", res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mencatat peninjauan evaluasi.");
    } finally {
      setRecording(false);
    }
  };

  if (loading) return <LoadingBlock label="Memuat metrik evaluasi model..." />;
  if (error && !summary) return <ErrorAlert message={error} />;
  if (!summary) return null;

  const methods = (["baseline", "reweighing", "gridsearch"] as const)
    .map((key) => ({ key, data: summary.model_comparison[key] }))
    .filter((m) => Boolean(m.data));

  const methodChartData = methods.map(({ key, data }) => ({
    name: formatModelNameLabel(key).split(" (")[0],
    Akurasi: Number((data.accuracy * 100).toFixed(2)),
    "Cakupan Deteksi": Number((data.recall_dropout * 100).toFixed(2)),
    "Selisih Gender": Number((data.eo_tpr_diff * 100).toFixed(2)),
  }));

  const genderChartData = methods.map(({ key, data }) => ({
    name: formatModelNameLabel(key).split(" (")[0],
    Perempuan: Number(((data.subgroups?.Perempuan?.tpr || 0) * 100).toFixed(2)),
    "Laki-laki": Number(((data.subgroups?.["Laki-laki"]?.tpr || 0) * 100).toFixed(2)),
  }));

  const multiDim = summary.multi_dimensional_audit || {};
  const extraDimensions = Object.entries(multiDim).filter(([k]) => k !== "gender");

  return (
    <div className="space-y-5">
      {/* Header & Tombol Catat Evaluasi */}
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg font-bold text-slate-800">
              Evaluasi & Audit Model
            </h1>
            <StatusBadge
              label={
                summary.is_fallback_mode
                  ? "Mode Tinjauan Manual Wajib"
                  : "Mode Pendukung Keputusan Aktif"
              }
              tone={summary.is_fallback_mode ? "amber" : "green"}
            />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Ringkasan kinerja deteksi model aktif saat ini:{" "}
            <strong>{formatModelNameLabel(summary.active_model_name)}</strong> pada 545 data uji historis.
          </p>
        </div>

        <button
          type="button"
          disabled={recording}
          onClick={() => void handleRecordAudit()}
          style={{ backgroundColor: "var(--brand-primary)" }}
          className="px-4 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 flex items-center gap-2 cursor-pointer"
        >
          <ClipboardCheck className="w-4 h-4" />
          {recording ? "Mencatat..." : "Catat Peninjauan Evaluasi"}
        </button>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      {summary.is_fallback_mode && (
        <InfoBanner
          title="Mengapa Model Standar yang Aktif?"
          description="Kandidat mitigasi terbaik pada pengujian validasi sempat menurunkan kepekaan deteksi salah satu kelompok mahasiswa melebihi batas aman 5% saat diuji. Karena itu, sistem tetap memakai model standar dan mewajibkan verifikasi dosen wali."
        />
      )}

      {/* Bagian 1: 4 KPI Konsisten Milik Model Aktif Saja */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Akurasi Model Aktif"
          value={formatPct(summary.accuracy, 1)}
          subtitle={`Skor F1: ${formatPct(summary.f1_score, 1)}`}
          icon={<Activity className="w-5 h-5" />}
          tone="green"
        />
        <KpiCard
          title="Cakupan Deteksi Risiko (Recall)"
          value={formatPct(summary.recall_dropout, 1)}
          subtitle={`IK 95%: [${formatPct(summary.recall_ci_low, 1)}, ${formatPct(summary.recall_ci_high, 1)}]`}
          icon={<Target className="w-5 h-5" />}
          tone="blue"
        />
        <KpiCard
          title="Ketepatan Sasaran (Precision)"
          value={formatPct(summary.precision_dropout, 1)}
          subtitle={`Beban kasus ditandai: ${formatPct(summary.caseload_pct, 1)} (${summary.caseload_flagged} mhs)`}
          icon={<BarChart3 className="w-5 h-5" />}
          tone="green"
        />
        <KpiCard
          title="Selisih Deteksi Antar-Gender"
          value={formatPct(summary.eo_tpr_diff, 1)}
          subtitle={`Indeks EO: ${summary.eo_tpr_diff.toFixed(4)} (target <= 0,08)`}
          icon={<Scale className="w-5 h-5" />}
          tone={summary.eo_tpr_diff <= 0.08 ? "green" : "amber"}
        />
      </div>

      {/* Bagian 2: Tabs Perbandingan 3 Metode & Pemerataan Kelompok */}
      <div className="bg-white rounded-2xl border border-[#E8EDF2] overflow-hidden">
        <div className="px-5 pt-3 border-b border-slate-100 flex items-center gap-6 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab("methods")}
            className={`pb-3 border-b-2 transition cursor-pointer ${
              tab === "methods"
                ? "border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            Perbandingan 3 Metode Mitigasi
          </button>
          <button
            type="button"
            onClick={() => setTab("subgroups")}
            className={`pb-3 border-b-2 transition cursor-pointer ${
              tab === "subgroups"
                ? "border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            Perbandingan per Kelompok
          </button>
        </div>

        <div className="p-5 space-y-5">
          {tab === "methods" ? (
            <>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={methodChartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                    <YAxis unit="%" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Akurasi" fill="#15803D" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Cakupan Deteksi" fill="#34D399" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Selisih Gender" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400">
                      <th className="py-2.5 pr-3">Metode</th>
                      <th className="py-2.5 px-3">Akurasi</th>
                      <th className="py-2.5 px-3">Precision</th>
                      <th className="py-2.5 px-3">Recall</th>
                      <th className="py-2.5 px-3">Selisih Gender (EO TPR)</th>
                      <th className="py-2.5 px-3">Equalized Odds</th>
                      <th className="py-2.5 px-3">Demographic Parity</th>
                      <th className="py-2.5 pl-3">Penurunan Maks. Kelompok</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs tabular-nums">
                    {methods.map(({ key, data }) => (
                      <tr key={key} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3 font-semibold text-slate-800">
                          {formatModelNameLabel(key)}
                          {key === summary.active_model_name && (
                            <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Aktif
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">{formatPct(data.accuracy, 2)}</td>
                        <td className="py-3 px-3">{formatPct(data.precision_dropout, 2)}</td>
                        <td className="py-3 px-3">{formatPct(data.recall_dropout, 2)}</td>
                        <td className="py-3 px-3 font-semibold">{data.eo_tpr_diff.toFixed(4)}</td>
                        <td className="py-3 px-3">{data.eo_diff.toFixed(4)}</td>
                        <td className="py-3 px-3">{data.dp_diff.toFixed(4)}</td>
                        <td className="py-3 pl-3">
                          <StatusBadge
                            label={formatPct(data.max_tpr_drop, 2)}
                            tone={data.max_tpr_drop > 0.05 ? "red" : "green"}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-semibold text-slate-800 mb-3">
                  Perbandingan Tingkat Deteksi (True Positive Rate) Berdasarkan Gender
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={genderChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#64748B" }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="Perempuan" fill="#15803D" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Laki-laki" fill="#64748B" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400">
                      <th className="py-2.5 pr-3">Metode</th>
                      <th className="py-2.5 px-3">Kelompok</th>
                      <th className="py-2.5 px-3">Jumlah Data Uji</th>
                      <th className="py-2.5 px-3">Proporsi Ditandai</th>
                      <th className="py-2.5 px-3">Tingkat Deteksi (TPR)</th>
                      <th className="py-2.5 pl-3">False Positive Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs tabular-nums">
                    {methods.flatMap(({ key, data }) =>
                      Object.values(data.subgroups || {}).map((sg) => (
                        <tr key={`${key}-${sg.label}`} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-3 font-medium text-slate-700">
                            {formatModelNameLabel(key)}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-800">{sg.label}</td>
                          <td className="py-2.5 px-3">{sg.count}</td>
                          <td className="py-2.5 px-3">{formatPct(sg.selection_rate, 1)}</td>
                          <td className="py-2.5 px-3 font-semibold">{formatPct(sg.tpr, 1)}</td>
                          <td className="py-2.5 pl-3">{formatPct(sg.fpr, 1)}</td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>

              {extraDimensions.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {extraDimensions.map(([dimKey, dim]) => (
                    <div
                      key={dimKey}
                      className="rounded-2xl border border-[#E8EDF2] bg-[#FAFBFD] p-4 space-y-2.5"
                    >
                      <h4 className="text-xs font-semibold text-slate-800">
                        Audit Dimensi Tambahan: {dim.dimension_label}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Selisih EO TPR Aktif:{" "}
                        <strong>{dim.active.eo_tpr_diff.toFixed(4)}</strong> · Disparate Impact:{" "}
                        <strong>{dim.active.disparate_impact.toFixed(3)}</strong>
                      </p>
                      <div className="space-y-1.5 text-xs">
                        {Object.values(dim.active.subgroups).map((sg) => (
                          <div
                            key={sg.label}
                            className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-100"
                          >
                            <span className="text-slate-700">
                              {sg.label} ({sg.count})
                            </span>
                            <span className="font-semibold text-slate-800 tabular-nums">
                              Deteksi {formatPct(sg.tpr, 1)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Catatan Keterbatasan Data (Collapsible) */}
      <details className="bg-white rounded-2xl border border-[#E8EDF2] p-4 text-xs text-slate-600">
        <summary className="font-semibold text-slate-800 cursor-pointer">
          Catatan Keterbatasan Data & Validitas Kontekstual
        </summary>
        <div className="mt-3 space-y-2 leading-relaxed">
          {summary.temporal_validity_note && <p>{summary.temporal_validity_note}</p>}
          {summary.proxy_disclaimer && <p>{summary.proxy_disclaimer}</p>}
        </div>
      </details>
    </div>
  );
}
