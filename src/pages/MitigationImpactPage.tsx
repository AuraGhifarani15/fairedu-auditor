import { useEffect, useState } from "react";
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
import {
  formatModelNameLabel,
  formatPct,
  formatWibTimestamp,
} from "../lib/format";
import type { AuditCompare, AuditLog, HistoricalStats } from "../types/api";
import {
  EmptyState,
  ErrorAlert,
  KpiCard,
  LoadingBlock,
  StatusBadge,
} from "../components/ui";
import { Database, GitCompare, History } from "lucide-react";

export function MitigationImpactPage() {
  const [compare, setCompare] = useState<AuditCompare | null>(null);
  const [historical, setHistorical] = useState<HistoricalStats | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"impact" | "historical" | "logs">("impact");

  useEffect(() => {
    Promise.all([
      apiRequest<AuditCompare>("/api/v1/audit/compare"),
      apiRequest<HistoricalStats>("/api/v1/audit/historical-stats"),
      apiRequest<AuditLog[]>("/api/v1/audit/logs"),
    ])
      .then(([cmp, hist, lgs]) => {
        setCompare(cmp);
        setHistorical(hist);
        setLogs(lgs);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Gagal memuat data audit."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Memuat dampak mitigasi & riwayat..." />;
  if (error) return <ErrorAlert message={error} />;
  if (!compare || !historical) return null;

  const impactChartData = (["baseline", "reweighing", "gridsearch"] as const)
    .filter((k) => Boolean(compare.model_comparison[k]))
    .map((k) => {
      const m = compare.model_comparison[k];
      return {
        name: formatModelNameLabel(k).split(" (")[0],
        "Deteksi Perempuan": Number(((m.subgroups?.Perempuan?.tpr || 0) * 100).toFixed(1)),
        "Deteksi Laki-laki": Number(((m.subgroups?.["Laki-laki"]?.tpr || 0) * 100).toFixed(1)),
      };
    });

  const histGenderData = Object.entries(historical.by_gender).map(([label, item]) => ({
    name: label,
    Lulus: item.graduate_count,
    Dropout: item.dropout_count,
  }));

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5">
        <h1 className="text-lg font-bold text-slate-800">
          Dampak Mitigasi, Data Historis & Riwayat Evaluasi
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Tinjau efek metode mitigasi antar-kelompok mahasiswa, statistik populasi historis, dan catatan evaluasi sistem.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-[#E8EDF2] overflow-hidden">
        <div className="px-5 pt-3 border-b border-slate-100 flex flex-wrap items-center gap-6 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab("impact")}
            className={`pb-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              tab === "impact"
                ? "border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            Perbandingan Dampak Mitigasi
          </button>
          <button
            type="button"
            onClick={() => setTab("historical")}
            className={`pb-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              tab === "historical"
                ? "border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            Ringkasan Data Historis ({historical.total_rows.toLocaleString("id-ID")})
          </button>
          <button
            type="button"
            onClick={() => setTab("logs")}
            className={`pb-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              tab === "logs"
                ? "border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Riwayat Evaluasi ({logs.length})
          </button>
        </div>

        <div className="p-5">
          {tab === "impact" && (
            <div className="space-y-5">
              {compare.comparison_samples.length === 0 ? (
                <EmptyState
                  title="Belum Ada Kasus Perubahan Prediksi Individu"
                  description={compare.empty_state_explanation}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                        <th className="py-2 pr-3">ID Sampel</th>
                        <th className="py-2 px-3">Risiko Standar</th>
                        <th className="py-2 pl-3">Risiko Model Aktif</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {compare.comparison_samples.map((s) => (
                        <tr key={s.sample_id}>
                          <td className="py-2.5 pr-3 font-semibold">{s.sample_id}</td>
                          <td className="py-2.5 px-3">{formatPct(s.baseline_risk_prob, 1)}</td>
                          <td className="py-2.5 pl-3">{formatPct(s.active_risk_prob, 1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold text-slate-800 mb-3">
                  Dampak Kelompok pada Data Uji (Tingkat Deteksi Kelompok Mahasiswa)
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={impactChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="Deteksi Perempuan" fill="#15803D" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Deteksi Laki-laki" fill="#94A3B8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {tab === "historical" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                <KpiCard
                  title="Total Mahasiswa Historis"
                  value={historical.total_rows.toLocaleString("id-ID")}
                  icon={<Database className="w-5 h-5" />}
                  tone="green"
                />
                <KpiCard
                  title="Data Latih (70%)"
                  value={(historical.split_counts.train || 0).toLocaleString("id-ID")}
                  icon={<Database className="w-5 h-5" />}
                  tone="blue"
                />
                <KpiCard
                  title="Data Validasi (15%)"
                  value={(historical.split_counts.val || 0).toLocaleString("id-ID")}
                  icon={<Database className="w-5 h-5" />}
                  tone="amber"
                />
                <KpiCard
                  title="Data Uji (15%)"
                  value={(historical.split_counts.test || 0).toLocaleString("id-ID")}
                  icon={<Database className="w-5 h-5" />}
                  tone="slate"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={histGenderData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="Lulus" fill="#15803D" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Dropout" fill="#E11D48" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5 text-xs">
                  {Object.entries(historical.by_gender).map(([label, item]) => (
                    <div
                      key={label}
                      className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">{label}</p>
                        <p className="text-slate-500 mt-0.5">
                          Lulus: {item.graduate_count} · Dropout: {item.dropout_count}
                        </p>
                      </div>
                      <StatusBadge
                        label={`Tingkat Dropout ${formatPct(item.dropout_rate, 1)}`}
                        tone="amber"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "logs" && (
            <div className="overflow-x-auto">
              {logs.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-8">
                  Belum ada catatan peninjauan evaluasi model. Klik “Catat Peninjauan Evaluasi” di halaman Evaluasi Model untuk merekam audit pertama.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                      <th className="py-2.5 pr-3">Referensi</th>
                      <th className="py-2.5 px-3">Waktu (WIB)</th>
                      <th className="py-2.5 px-3">Model Aktif</th>
                      <th className="py-2.5 px-3">Status Layanan</th>
                      <th className="py-2.5 px-3">Peninjau</th>
                      <th className="py-2.5 pl-3">Ringkasan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3 font-mono font-semibold text-slate-600">
                          {row.artifact_hash.slice(0, 8).toUpperCase()}
                        </td>
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {formatWibTimestamp(row.created_at)}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-800">
                          {formatModelNameLabel(row.active_model_name)}
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge
                            label={
                              row.is_fallback_mode
                                ? "Tinjauan Manual Wajib"
                                : "Rekomendasi Aktif"
                            }
                            tone={row.is_fallback_mode ? "amber" : "green"}
                          />
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {row.evaluated_by_name || "-"}
                        </td>
                        <td className="py-3 pl-3 text-slate-600">
                          {String(row.summary?.note || "Peninjauan evaluasi model tercatat.")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
