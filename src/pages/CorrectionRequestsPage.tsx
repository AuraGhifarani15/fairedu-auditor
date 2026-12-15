import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, FileEdit, X } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatFeatureValue, formatWibTimestamp } from "../lib/format";
import type { CorrectionRequest, FeatureSchemaItem, SchemaResponse } from "../types/api";
import { ErrorAlert, LoadingBlock, Modal, StatusBadge } from "../components/ui";

export function CorrectionRequestsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "manager_admin" || user?.role === "system_admin";

  const [items, setItems] = useState<CorrectionRequest[]>([]);
  const [schemaByName, setSchemaByName] = useState<Record<string, FeatureSchemaItem>>({});
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reviewTarget, setReviewTarget] = useState<CorrectionRequest | null>(null);
  const [reviewAction, setReviewAction] = useState<"APPROVED" | "REJECTED">("APPROVED");
  const [reviewNote, setReviewNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = statusFilter
        ? `/api/v1/correction-requests?status=${statusFilter}`
        : "/api/v1/correction-requests";
      const [reqs, schemaRes] = await Promise.all([
        apiRequest<CorrectionRequest[]>(url),
        apiRequest<SchemaResponse>("/api/v1/schema"),
      ]);
      setItems(reqs);
      const map: Record<string, FeatureSchemaItem> = {};
      for (const s of schemaRes.features) map[s.column_name] = s;
      setSchemaByName(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat tiket koreksi.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setError(null);
    setSubmitting(true);
    try {
      await apiRequest(`/api/v1/manage/correction-requests/${reviewTarget.id}`, {
        method: "PATCH",
        body: {
          status: reviewAction,
          review_note: reviewNote.trim(),
          apply_changes: reviewAction === "APPROVED",
        },
      });
      setReviewTarget(null);
      setReviewNote("");
      toast.success(
        reviewAction === "APPROVED" ? "Ajuan Koreksi Disetujui" : "Ajuan Koreksi Ditolak",
        reviewAction === "APPROVED"
          ? `Perubahan kasus ${reviewTarget.case_code} telah diterapkan dan dihitung ulang.`
          : `Tiket koreksi kasus ${reviewTarget.case_code} ditandai ditolak.`,
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses tiket koreksi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Antrean Permintaan Koreksi Data</h1>
          <p className="text-xs text-slate-500 mt-1">
            {isAdmin
              ? "Tinjau usulan perbaikan data input dari dosen wali. Persetujuan akan memicu perhitungan ulang model otomatis."
              : "Pantau status usulan perbaikan input kasus yang Anda ajukan kepada admin pengelola."}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {[
            { value: "", label: "Semua" },
            { value: "PENDING", label: "Menunggu" },
            { value: "APPROVED", label: "Disetujui" },
            { value: "REJECTED", label: "Ditolak" },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3 py-1.5 rounded-xl font-medium transition cursor-pointer ${
                statusFilter === tab.value
                  ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-semibold border border-[var(--brand-primary-border)]"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <div className="bg-white rounded-2xl border border-[#E8EDF2] overflow-hidden">
        <div
          className="px-5 py-3.5 flex items-center gap-2.5 border-b border-[#E8EDF2]"
          style={{ backgroundColor: "var(--brand-primary-soft)" }}
        >
          <FileEdit className="w-4 h-4" style={{ color: "var(--brand-primary)" }} />
          <span className="text-sm font-semibold text-slate-800">Daftar Tiket Koreksi</span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
            {items.length} Total
          </span>
        </div>

        <div className="p-5">
          {loading ? (
            <LoadingBlock />
          ) : !items.length ? (
            <p className="text-center text-xs text-slate-400 py-8">
              Belum ada permintaan koreksi kasus.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400">
                    <th className="py-2.5 pr-3">Kode Kasus</th>
                    <th className="py-2.5 px-3">Pengaju</th>
                    <th className="py-2.5 px-3">Usulan Perubahan</th>
                    <th className="py-2.5 px-3">Alasan</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Waktu</th>
                    {isAdmin && <th className="py-2.5 pl-3 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {items.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-semibold">
                        <Link
                          to={`/cases/${t.case_code}`}
                          className="hover:underline"
                          style={{ color: "var(--brand-primary)" }}
                        >
                          {t.case_code}
                        </Link>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{t.requested_by_name || "-"}</td>
                      <td className="py-3 px-3 text-slate-700">
                        {Object.entries(t.requested_changes).map(([col, val]) => (
                          <div key={col}>
                            <span className="text-slate-500">
                              {schemaByName[col]?.label_id || col}:
                            </span>{" "}
                            <strong>{formatFeatureValue(col, val, schemaByName)}</strong>
                          </div>
                        ))}
                      </td>
                      <td className="py-3 px-3 text-slate-600 max-w-xs">{t.reason}</td>
                      <td className="py-3 px-3">
                        <StatusBadge
                          label={
                            t.status === "APPROVED"
                              ? "Disetujui"
                              : t.status === "REJECTED"
                                ? "Ditolak"
                                : "Menunggu"
                          }
                          tone={
                            t.status === "APPROVED"
                              ? "green"
                              : t.status === "REJECTED"
                                ? "red"
                                : "amber"
                          }
                        />
                        {t.review_note && (
                          <p className="text-[11px] text-slate-400 mt-1">{t.review_note}</p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                        {formatWibTimestamp(t.created_at)}
                      </td>
                      {isAdmin && (
                        <td className="py-3 pl-3 text-right">
                          {t.status === "PENDING" ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewTarget(t);
                                  setReviewAction("APPROVED");
                                  setReviewNote("");
                                }}
                                className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                title="Setujui & Terapkan"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewTarget(t);
                                  setReviewAction("REJECTED");
                                  setReviewNote("");
                                }}
                                className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                                title="Tolak"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">Selesai</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(reviewTarget)}
        title={
          reviewAction === "APPROVED"
            ? `Setujui & Terapkan Koreksi (${reviewTarget?.case_code})`
            : `Tolak Ajuan Koreksi (${reviewTarget?.case_code})`
        }
        onClose={() => setReviewTarget(null)}
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <p className="text-xs text-slate-500">
            {reviewAction === "APPROVED"
              ? "Perubahan fitur akan langsung diterapkan dan model akan menghitung ulang skor risiko secara otomatis."
              : "Berikan alasan penolakan yang jelas bagi dosen wali pengaju."}
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Catatan Peninjauan (Wajib)
            </label>
            <textarea
              rows={2}
              required
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer ${
                reviewAction === "APPROVED" ? "bg-emerald-700" : "bg-rose-600"
              }`}
            >
              {submitting ? "Memproses..." : "Konfirmasi"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
