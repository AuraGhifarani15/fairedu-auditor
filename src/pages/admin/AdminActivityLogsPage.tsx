import { useCallback, useEffect, useState } from "react";
import { Activity, Download, RefreshCw } from "lucide-react";
import { apiDownloadFile, apiRequest } from "../../lib/api";
import { useToast } from "../../context/ToastContext";
import { formatRoleLabel, formatWibTimestamp } from "../../lib/format";
import { formatActivityMeta } from "../../lib/notifications";
import type { PaginatedActivityLogs } from "../../types/api";
import {
  ErrorAlert,
  LoadingBlock,
  PaginationBar,
  StatusBadge,
} from "../../components/ui";

export function AdminActivityLogsPage() {
  const toast = useToast();
  const [data, setData] = useState<PaginatedActivityLogs | null>(null);
  const [actorRole, setActorRole] = useState("");
  const [action, setAction] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 20;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const buildParams = useCallback(
    (includePaging = true) => {
      const params = new URLSearchParams();
      if (includePaging) {
        params.set("limit", String(limit));
        params.set("offset", String(offset));
      }
      if (actorRole) params.set("actor_role", actorRole);
      if (action.trim()) params.set("action", action.trim().toUpperCase());
      if (dateFrom) params.set("date_from", dateFrom);
      if (dateTo) params.set("date_to", dateTo);
      return params;
    },
    [action, actorRole, dateFrom, dateTo, offset],
  );

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = buildParams(true);
      const res = await apiRequest<PaginatedActivityLogs>(
        `/api/v1/admin/activity-logs?${params.toString()}`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat log aktivitas.");
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const handleExportCsv = async () => {
    setError(null);
    try {
      const params = buildParams(false);
      params.set("format", "csv");
      await apiDownloadFile(
        `/api/v1/admin/activity-logs?${params.toString()}`,
        "log_aktivitas_sistem.csv",
      );
      toast.success("Log Aktivitas Diekspor", "Berkas log_aktivitas_sistem.csv berhasil diunduh.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengekspor log aktivitas.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Log Aktivitas Sistem</h1>
          <p className="text-xs text-slate-500 mt-1">
            Rekam jejak seluruh aksi pengguna dan sistem yang terkunci tidak dapat diubah atau dihapus.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchLogs()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            style={{ backgroundColor: "var(--brand-primary)" }}
            className="px-4 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor CSV
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <select
          value={actorRole}
          onChange={(e) => {
            setActorRole(e.target.value);
            setOffset(0);
          }}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
        >
          <option value="">Semua Role Aktor</option>
          <option value="staff">Dosen Wali (staff)</option>
          <option value="manager_admin">Admin Pengelola (manager_admin)</option>
          <option value="system_admin">Admin Sistem (system_admin)</option>
          <option value="anonymous">Anonim</option>
        </select>

        <input
          type="text"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setOffset(0);
          }}
          placeholder="Filter kode aksi (mis. LOGIN_SUCCESS)"
          className="px-3 py-2 text-xs rounded-xl border border-slate-200"
        />

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setOffset(0);
          }}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setOffset(0);
          }}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200"
        />
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <div className="bg-white rounded-2xl border border-[#E8EDF2] overflow-hidden">
        <div
          className="px-5 py-3.5 flex items-center gap-2.5 border-b border-[#E8EDF2]"
          style={{ backgroundColor: "var(--brand-primary-soft)" }}
        >
          <Activity className="w-4 h-4" style={{ color: "var(--brand-primary)" }} />
          <span className="text-sm font-semibold text-slate-800">Riwayat Jejak Sistem</span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
            {data?.total ?? 0} Total
          </span>
        </div>

        <div className="p-5">
          {loading ? (
            <LoadingBlock />
          ) : !data?.items.length ? (
            <p className="text-center text-xs text-slate-400 py-8">
              Tidak ada catatan aktivitas sesuai filter.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                      <th className="py-2.5 pr-3">Waktu (WIB)</th>
                      <th className="py-2.5 px-3">Aktor</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">Aksi</th>
                      <th className="py-2.5 px-3">Target</th>
                      <th className="py-2.5 pl-3">IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.items.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">
                          {formatWibTimestamp(row.created_at)}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-800">
                          {row.actor_name || row.actor_username || "Sistem / Anonim"}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusBadge
                            label={formatRoleLabel(row.actor_role)}
                            tone={
                              row.actor_role === "system_admin"
                                ? "red"
                                : row.actor_role === "manager_admin"
                                  ? "blue"
                                  : "slate"
                            }
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-medium text-slate-800">
                            {formatActivityMeta(row).title}
                          </p>
                          <p className="font-mono text-[10px] text-slate-400">{row.action}</p>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {row.target_type ? `${row.target_type}: ` : ""}
                          {row.target_id || "-"}
                        </td>
                        <td className="py-2.5 pl-3 text-slate-400">{row.ip_address || "-"}</td>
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
