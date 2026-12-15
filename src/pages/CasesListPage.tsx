import React, { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Archive,
  ClipboardList,
  Eye,
  FilePlus2,
  RefreshCw,
  Search,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import {
  formatDecisionLabel,
  formatPct,
  formatWibTimestamp,
  formatWorkflowLabel,
} from "../lib/format";
import type {
  AcademicPeriod,
  AcademicUnit,
  PaginatedAssessments,
  User,
} from "../types/api";
import {
  ErrorAlert,
  LoadingBlock,
  PaginationBar,
  StatusBadge,
} from "../components/ui";
import { AlertSirenIcon } from "../components/icons";

export function CasesListPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const isAdmin = user?.role === "manager_admin" || user?.role === "system_admin";

  const [data, setData] = useState<PaginatedAssessments | null>(null);
  const [units, setUnits] = useState<AcademicUnit[]>([]);
  const [periods, setPeriods] = useState<AcademicPeriod[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);

  const [search, setSearch] = useState("");
  const [decision, setDecision] = useState(() => searchParams.get("decision") || "");
  const [workflowStatus, setWorkflowStatus] = useState("");
  const [prediction, setPrediction] = useState("");
  const [unitId, setUnitId] = useState("");
  const [periodId, setPeriodId] = useState("");
  const [assignedToId, setAssignedToId] = useState("");
  const [archiveMode, setArchiveMode] = useState<"active" | "all" | "archived">("active");
  const [offset, setOffset] = useState(0);
  const limit = 10;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([
      apiRequest<AcademicUnit[]>("/api/v1/master/units"),
      apiRequest<AcademicPeriod[]>("/api/v1/master/periods"),
      apiRequest<User[]>(
        user?.role === "system_admin"
          ? "/api/v1/admin/users?role=staff"
          : "/api/v1/manage/staff",
      ),
    ])
      .then(([u, p, s]) => {
        setUnits(u);
        setPeriods(p);
        setStaffList(s);
      })
      .catch(() => {});
  }, [isAdmin, user?.role]);

  const fetchCases = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    if (search.trim()) params.set("search", search.trim());
    if (decision) params.set("decision", decision);
    if (workflowStatus) params.set("workflow_status", workflowStatus);
    if (prediction !== "") params.set("prediction", prediction);
    if (isAdmin) {
      if (unitId) params.set("unit_id", unitId);
      if (periodId) params.set("period_id", periodId);
      if (assignedToId) params.set("assigned_to_user_id", assignedToId);
      if (archiveMode === "all") params.set("include_archived", "true");
      if (archiveMode === "archived") params.set("archived_only", "true");
    }

    try {
      const res = await apiRequest<PaginatedAssessments>(
        `/api/v1/assessments?${params.toString()}`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar kasus.");
    } finally {
      setLoading(false);
    }
  }, [
    archiveMode,
    assignedToId,
    decision,
    isAdmin,
    offset,
    periodId,
    prediction,
    search,
    unitId,
    workflowStatus,
  ]);

  useEffect(() => {
    const paramDecision = searchParams.get("decision") || "";
    setDecision(paramDecision);
    setOffset(0);
  }, [searchParams]);

  useEffect(() => {
    void fetchCases();
  }, [fetchCases]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <div className="space-y-4">
      {/* Toolbar Atas (sesuai gaya referensi Daftar Data) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOffset(0);
            }}
            placeholder="Cari kode kasus..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchCases()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Muat Ulang
          </button>
          <Link
            to="/cases/new"
            style={{ backgroundColor: "var(--brand-primary)" }}
            className="px-4 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 flex items-center gap-1.5"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Penilaian Baru
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
        <select
          value={prediction}
          onChange={(e) => {
            setPrediction(e.target.value);
            setOffset(0);
          }}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
        >
          <option value="">Semua Tingkat Risiko</option>
          <option value="1">Prioritas Pendampingan</option>
          <option value="0">Risiko Rendah</option>
        </select>

        <select
          value={decision}
          onChange={(e) => {
            setDecision(e.target.value);
            setOffset(0);
          }}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
        >
          <option value="">Semua Keputusan Dosen</option>
          <option value="MENUNGGU_PENINJAUAN">Menunggu Peninjauan</option>
          <option value="PERLU_PENDAMPINGAN">Perlu Pendampingan</option>
          <option value="PERLU_EVALUASI_LANJUT">Perlu Evaluasi Lanjut</option>
          <option value="TIDAK_PERLU_PENDAMPINGAN">Tidak Perlu Pendampingan</option>
        </select>

        <select
          value={workflowStatus}
          onChange={(e) => {
            setWorkflowStatus(e.target.value);
            setOffset(0);
          }}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
        >
          <option value="">Semua Status Alur</option>
          <option value="MENUNGGU_PENINJAUAN">Menunggu Peninjauan</option>
          <option value="DALAM_PENDAMPINGAN">Dalam Pendampingan</option>
          <option value="ESKALASI">Eskalasi</option>
          <option value="SELESAI">Selesai</option>
        </select>

        {isAdmin && (
          <>
            <select
              value={unitId}
              onChange={(e) => {
                setUnitId(e.target.value);
                setOffset(0);
              }}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="">Semua Unit / Prodi</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </select>

            <select
              value={assignedToId}
              onChange={(e) => {
                setAssignedToId(e.target.value);
                setOffset(0);
              }}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="">Semua Dosen Wali</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name}
                </option>
              ))}
            </select>

            <select
              value={archiveMode}
              onChange={(e) => {
                setArchiveMode(e.target.value as "active" | "all" | "archived");
                setOffset(0);
              }}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="active">Kasus Aktif Saja</option>
              <option value="all">Aktif & Diarsipkan</option>
              <option value="archived">Hanya Arsip</option>
            </select>

            <select
              value={periodId}
              onChange={(e) => {
                setPeriodId(e.target.value);
                setOffset(0);
              }}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="">Semua Periode</option>
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      {/* Kartu Tabel Utama */}
      <div className="bg-white rounded-2xl border border-[#E8EDF2] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div
          className="px-5 py-3.5 flex items-center gap-2.5 border-b border-[#E8EDF2]"
          style={{ backgroundColor: "var(--brand-primary-soft)" }}
        >
          <ClipboardList className="w-4 h-4" style={{ color: "var(--brand-primary)" }} />
          <span className="text-sm font-semibold text-slate-800">
            Data Kasus Pendampingan
          </span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
            {data?.total ?? 0} Total
          </span>
        </div>

        <div className="p-5">
          {loading ? (
            <LoadingBlock />
          ) : !data?.items.length ? (
            <p className="text-center text-xs text-slate-400 py-8">
              Tidak ada kasus yang cocok dengan filter pencarian Anda.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400">
                      <th className="py-2.5 pr-3">No</th>
                      <th className="py-2.5 px-3">Kode Kasus</th>
                      <th className="py-2.5 px-3">Unit</th>
                      <th className="py-2.5 px-3">Dosen Wali</th>
                      <th className="py-2.5 px-3">Risiko</th>
                      <th className="py-2.5 px-3">Keputusan</th>
                      <th className="py-2.5 px-3">Status Alur</th>
                      <th className="py-2.5 px-3">Dibuat</th>
                      <th className="py-2.5 pl-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {data.items.map((item, idx) => (
                      <tr key={item.case_code} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3 text-slate-500 tabular-nums">
                          {offset + idx + 1}
                        </td>
                        <td className="py-3 px-3 font-semibold">
                          <Link
                            to={`/cases/${item.case_code}`}
                            className="hover:underline"
                            style={{ color: "var(--brand-primary)" }}
                          >
                            {item.case_code}
                          </Link>
                          {item.is_archived && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] text-slate-400">
                              <Archive className="w-3 h-3" />
                              Arsip
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-600">{item.unit_code || "-"}</td>
                        <td className="py-3 px-3 text-slate-600">
                          {item.assigned_to_name || "-"}
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge
                            label={`${formatPct(item.risk_probability)} · ${item.prediction === 1 ? "Prioritas" : "Rendah"}`}
                            tone={item.prediction === 1 ? "red" : "green"}
                            icon={
                              item.prediction === 1 ? (
                                <AlertSirenIcon className="w-3.5 h-3.5 shrink-0" />
                              ) : undefined
                            }
                          />
                        </td>
                        <td className="py-3 px-3 text-slate-700">
                          {formatDecisionLabel(item.human_decision)}
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge
                            label={formatWorkflowLabel(item.workflow_status)}
                            tone={
                              item.workflow_status === "SELESAI"
                                ? "green"
                                : item.workflow_status === "ESKALASI"
                                  ? "red"
                                  : item.workflow_status === "DALAM_PENDAMPINGAN"
                                    ? "blue"
                                    : "amber"
                            }
                          />
                        </td>
                        <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                          {formatWibTimestamp(item.created_at)}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <Link
                            to={`/cases/${item.case_code}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            title="Buka Detail Kasus"
                          >
                            <Eye className="w-3.5 h-3.5 text-amber-600" />
                            <span>Detail</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                total={data.total}
                limit={limit}
                offset={offset}
                onPageChange={setOffset}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
