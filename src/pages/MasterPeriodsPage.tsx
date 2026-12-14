import React, { useCallback, useEffect, useState } from "react";
import { CalendarRange, Edit3, Plus, RefreshCw } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import type { AcademicPeriod } from "../types/api";
import { ErrorAlert, LoadingBlock, Modal, StatusBadge } from "../components/ui";

export function MasterPeriodsPage() {
  const toast = useToast();
  const [periods, setPeriods] = useState<AcademicPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicPeriod | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadPeriods = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AcademicPeriod[]>("/api/v1/master/periods");
      setPeriods(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat periode akademik.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPeriods();
  }, [loadPeriods]);

  const openCreate = () => {
    setEditing(null);
    setCode("");
    setName("");
    setStartDate("");
    setEndDate("");
    setIsActive(false);
    setModalOpen(true);
  };

  const openEdit = (p: AcademicPeriod) => {
    setEditing(p);
    setCode(p.code);
    setName(p.name);
    setStartDate(p.start_date || "");
    setEndDate(p.end_date || "");
    setIsActive(p.is_active);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (editing) {
        await apiRequest(`/api/v1/master/periods/${editing.id}`, {
          method: "PATCH",
          body: {
            name: name.trim(),
            start_date: startDate || null,
            end_date: endDate || null,
            is_active: isActive,
          },
        });
        toast.success("Periode Diperbarui", `Periode ${name.trim()} berhasil diperbarui.`);
      } else {
        await apiRequest("/api/v1/master/periods", {
          method: "POST",
          body: {
            code: code.trim().toUpperCase(),
            name: name.trim(),
            start_date: startDate || null,
            end_date: endDate || null,
            is_active: isActive,
          },
        });
        toast.success("Periode Ditambahkan", `Periode ${name.trim()} telah terdaftar.`);
      }
      setModalOpen(false);
      await loadPeriods();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan periode.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Periode Akademik</h1>
          <p className="text-xs text-slate-500">
            Mengatur periode semester aktif sebagai rujukan default penilaian kasus baru.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadPeriods()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            style={{ backgroundColor: "var(--brand-primary)" }}
            className="px-4 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Periode
          </button>
        </div>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <div className="bg-white rounded-2xl border border-[#E8EDF2] overflow-hidden">
        <div
          className="px-5 py-3.5 flex items-center gap-2.5 border-b border-[#E8EDF2]"
          style={{ backgroundColor: "var(--brand-primary-soft)" }}
        >
          <CalendarRange className="w-4 h-4" style={{ color: "var(--brand-primary)" }} />
          <span className="text-sm font-semibold text-slate-800">Daftar Periode Akademik</span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
            {periods.length} Total
          </span>
        </div>

        <div className="p-5">
          {loading ? (
            <LoadingBlock />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                    <th className="py-2.5 pr-3">Kode</th>
                    <th className="py-2.5 px-3">Nama Periode</th>
                    <th className="py-2.5 px-3">Tanggal Mulai</th>
                    <th className="py-2.5 px-3">Tanggal Selesai</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {periods.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-semibold" style={{ color: "var(--brand-primary)" }}>
                        {p.code}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">{p.name}</td>
                      <td className="py-3 px-3 text-slate-500">{p.start_date || "-"}</td>
                      <td className="py-3 px-3 text-slate-500">{p.end_date || "-"}</td>
                      <td className="py-3 px-3">
                        <StatusBadge
                          label={p.is_active ? "Periode Aktif" : "Arsip"}
                          tone={p.is_active ? "green" : "slate"}
                        />
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg border border-slate-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit Periode (${editing.code})` : "Tambah Periode Akademik"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {!editing && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kode Periode (contoh: 2026-2)
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Periode
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Genap 2026/2027"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tanggal Mulai
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tanggal Selesai
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Jadikan periode aktif saat ini (otomatis menonaktifkan periode lain)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ backgroundColor: "var(--brand-primary)" }}
              className="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer"
            >
              {saving ? "Menyimpan..." : "Simpan Periode"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
