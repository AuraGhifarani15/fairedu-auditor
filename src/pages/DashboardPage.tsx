import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Archive,
  CalendarClock,
  ClipboardCheck,
  FilePlus2,
  FolderKanban,
  Users,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import {
  formatDecisionLabel,
  formatPct,
  formatShortDate,
  formatWibTimestamp,
  formatWorkflowLabel,
} from "../lib/format";
import type { DashboardSummary } from "../types/api";
import {
  ErrorAlert,
  InfoBanner,
  KpiCard,
  LoadingBlock,
  StatusBadge,
} from "../components/ui";

const DONUT_COLORS = ["#15803D", "#F59E0B", "#E11D48", "#64748B"];

export function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<DashboardSummary>("/api/v1/dashboard/summary")
      .then(setSummary)
      .catch((err) => setError(err instanceof Error ? err.message : "Gagal memuat ringkasan."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Menyiapkan ringkasan dashboard..." />;
  if (error) return <ErrorAlert message={error} />;
  if (!summary) return null;

  const isStaff = summary.role === "staff";
  const workflowEntries = Object.entries(summary.workflow_breakdown || {}).map(
    ([key, value]) => ({
      name: formatWorkflowLabel(key),
      value,
    }),
  );
  const nonZeroWorkflow = workflowEntries.filter((w) => w.value > 0);
  const donutData = nonZeroWorkflow.length
    ? nonZeroWorkflow
    : [{ name: "Belum ada kasus", value: 1 }];

  return (
    <div className="space-y-5">
      {/* Header Kartu Selamat Datang */}
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span
            className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
            style={{
              backgroundColor: "var(--brand-primary-soft)",
              color: "var(--brand-primary)",
            }}
          >
            RINGKASAN OPERASIONAL
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800 mt-2">
            Selamat Datang, {user?.full_name}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isStaff
              ? "Pantau daftar mahasiswa bimbingan Anda dan atur jadwal pendampingan sejak Semester 1."
              : "Pantau beban pendampingan mahasiswa di tiap program studi dan tindak lanjut yang berjalan."}
          </p>
        </div>

        <Link
          to="/cases/new"
          style={{ backgroundColor: "var(--brand-primary)" }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-semibold hover:opacity-95 transition shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          Buat Penilaian Kasus Baru
        </Link>
      </div>

      {summary.requires_manual_verification && (
        <InfoBanner
          title="Keputusan Akhir di Tangan Dosen Wali"
          description="Skor risiko hanya menjadi rujukan awal. Penetapan pendampingan sepenuhnya diputuskan oleh dosen wali setelah meninjau kondisi mahasiswa."
        />
      )}

      {/* 4 Kartu KPI Adaptif */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title={isStaff ? "Total Kasus Saya" : "Total Kasus Aktif"}
          value={summary.kpis.total_cases}
          subtitle="Rekam anonim Semester 1"
          icon={<FolderKanban className="w-5 h-5" />}
          tone="green"
        />
        <KpiCard
          title="Prioritas Pendampingan"
          value={summary.kpis.high_risk_cases}
          subtitle="Perlu perhatian dosen"
          icon={<AlertTriangle className="w-5 h-5" />}
          tone="red"
        />
        <KpiCard
          title="Menunggu Keputusan"
          value={summary.kpis.pending_decisions}
          subtitle="Perlu tinjauan dosen wali"
          icon={<ClipboardCheck className="w-5 h-5" />}
          tone="amber"
        />
        {isStaff ? (
          <KpiCard
            title="Jadwal Evaluasi Dekat"
            value={summary.kpis.due_followups || 0}
            subtitle="Tindak lanjut <= 7 hari"
            icon={<CalendarClock className="w-5 h-5" />}
            tone="blue"
          />
        ) : (
          <KpiCard
            title="Kasus Diarsipkan"
            value={summary.kpis.archived_cases || 0}
            subtitle={`Tiket koreksi: ${summary.kpis.pending_correction_requests || 0} · Reset sandi: ${summary.kpis.pending_password_resets || 0}`}
            icon={<Archive className="w-5 h-5" />}
            tone="slate"
          />
        )}
      </div>

      {/* Baris Utama: Donut Alur Kerja + Kasus Terbaru */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Kiri: Distribusi Status Alur Kerja */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-col">
          <h2 className="text-sm font-semibold text-slate-800">
            Distribusi Status Pendampingan
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Progres tindak lanjut kasus aktif</p>

          <div className="relative h-56 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={nonZeroWorkflow.length ? 3 : 0}
                >
                  {donutData.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        nonZeroWorkflow.length
                          ? DONUT_COLORS[idx % DONUT_COLORS.length]
                          : "#E2E8F0"
                      }
                    />
                  ))}
                </Pie>
                {nonZeroWorkflow.length > 0 && <Tooltip />}
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[11px] text-slate-400">Total Kasus</span>
              <span className="text-2xl font-bold text-slate-800 tabular-nums">
                {summary.kpis.total_cases}
              </span>
            </div>
          </div>

          <div className="space-y-2 mt-auto pt-2 border-t border-slate-100">
            {workflowEntries.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-semibold text-slate-800 tabular-nums">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Kanan: Tabel Kasus Terbaru */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">
                Penilaian Kasus Terbaru
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Klik kode kasus untuk mencatat keputusan atau tindak lanjut
              </p>
            </div>
            <Link
              to="/cases"
              className="text-xs font-semibold hover:underline"
              style={{ color: "var(--brand-primary)" }}
            >
              Lihat Semua →
            </Link>
          </div>

          {summary.recent_cases.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Belum ada kasus penilaian yang tercatat.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400">
                    <th className="py-2.5 pr-3">Kode Kasus</th>
                    <th className="py-2.5 px-3">Unit</th>
                    <th className="py-2.5 px-3">Risiko</th>
                    <th className="py-2.5 px-3">Keputusan Dosen</th>
                    <th className="py-2.5 pl-3">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {summary.recent_cases.map((c) => (
                    <tr key={c.case_code} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-semibold">
                        <Link
                          to={`/cases/${c.case_code}`}
                          className="hover:underline"
                          style={{ color: "var(--brand-primary)" }}
                        >
                          {c.case_code}
                        </Link>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{c.unit_code || "-"}</td>
                      <td className="py-3 px-3">
                        <StatusBadge
                          label={`${formatPct(c.risk_probability)} · ${c.prediction === 1 ? "Prioritas" : "Rendah"}`}
                          tone={c.prediction === 1 ? "red" : "green"}
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        {formatDecisionLabel(c.human_decision)}
                      </td>
                      <td className="py-3 pl-3 text-slate-400 whitespace-nowrap">
                        {formatWibTimestamp(c.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Baris Bawah Adaptif: Jadwal Followup (Staff) vs Beban Dosen Wali (Admin) */}
      {isStaff ? (
        <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5">
          <h2 className="text-sm font-semibold text-slate-800">
            Pengingat Jadwal Evaluasi Pendampingan
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Daftar rencana peninjauan berikutnya pada kasus mahasiswa Anda
          </p>
          {!summary.upcoming_followups?.length ? (
            <p className="text-xs text-slate-400 py-4">
              Belum ada jadwal tindak lanjut mendatang yang ditetapkan.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {summary.upcoming_followups.map((f) => (
                <Link
                  key={f.id}
                  to={`/cases/${f.case_code}`}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[var(--brand-primary)] transition flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{f.case_code}</p>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{f.note}</p>
                  </div>
                  <StatusBadge
                    label={formatShortDate(f.next_review_date)}
                    tone="blue"
                  />
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{
                  backgroundColor: "var(--brand-primary-soft)",
                  color: "var(--brand-primary)",
                }}
              >
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-800">
                  Rekap Beban Pendampingan per Dosen Wali
                </h2>
                <p className="text-xs text-slate-400">
                  Distribusi kasus aktif, prioritas risiko, dan status menunggu peninjauan
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/correction-requests"
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
              >
                Tiket Koreksi: {summary.kpis.pending_correction_requests || 0}
              </Link>
              <Link
                to={user?.role === "system_admin" ? "/admin/users" : "/users/staff"}
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                Tiket Reset Sandi: {summary.kpis.pending_password_resets || 0}
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400">
                  <th className="py-2.5 pr-3">Dosen Wali</th>
                  <th className="py-2.5 px-3">Unit / Prodi</th>
                  <th className="py-2.5 px-3">Kasus Aktif</th>
                  <th className="py-2.5 px-3">Risiko Tinggi</th>
                  <th className="py-2.5 pl-3">Menunggu Keputusan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {(summary.staff_workload || []).map((row) => (
                  <tr key={row.user_id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 font-semibold text-slate-800">
                      {row.full_name}{" "}
                      <span className="font-normal text-slate-400">(@{row.username})</span>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{row.unit_name || "-"}</td>
                    <td className="py-3 px-3 font-semibold tabular-nums">{row.active_cases}</td>
                    <td className="py-3 px-3">
                      <StatusBadge label={String(row.high_risk_cases)} tone="red" />
                    </td>
                    <td className="py-3 pl-3">
                      <StatusBadge label={String(row.pending_decisions)} tone="amber" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
