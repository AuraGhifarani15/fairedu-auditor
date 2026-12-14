import React, { useCallback, useEffect, useState } from "react";
import { Building2, Edit3, Plus, RefreshCw, Search } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import { formatWibTimestamp } from "../lib/format";
import type { AcademicUnit } from "../types/api";
import { ErrorAlert, LoadingBlock, Modal, StatusBadge } from "../components/ui";

export function MasterUnitsPage() {
  const toast = useToast();
  const [units, setUnits] = useState<AcademicUnit[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicUnit | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [faculty, setFaculty] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadUnits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AcademicUnit[]>("/api/v1/master/units");
      setUnits(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data unit.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUnits();
  }, [loadUnits]);

  const openCreate = () => {
    setEditing(null);
    setCode("");
    setName("");
    setFaculty("Fakultas Ilmu Komputer");
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (u: AcademicUnit) => {
    setEditing(u);
    setCode(u.code);
    setName(u.name);
    setFaculty(u.faculty);
    setIsActive(u.is_active);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (editing) {
        await apiRequest(`/api/v1/master/units/${editing.id}`, {
          method: "PATCH",
          body: { name: name.trim(), faculty: faculty.trim(), is_active: isActive },
        });
        toast.success("Unit Diperbarui", `Data unit ${editing.code} berhasil disimpan.`);
      } else {
        await apiRequest("/api/v1/master/units", {
          method: "POST",
          body: {
            code: code.trim().toUpperCase(),
            name: name.trim(),
            faculty: faculty.trim(),
            is_active: isActive,
          },
        });
        toast.success("Unit Ditambahkan", `Program studi ${code.trim().toUpperCase()} telah terdaftar.`);
      }
      setModalOpen(false);
      await loadUnits();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan data unit.");
    } finally {
      setSaving(false);
    }
  };

  const filtered = units.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      u.code.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q) ||
      u.faculty.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari unit / program studi..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white rounded-xl border border-slate-200"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadUnits()}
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
            Tambah Unit
          </button>
        </div>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <div className="bg-white rounded-2xl border border-[#E8EDF2] overflow-hidden">
        <div
          className="px-5 py-3.5 flex items-center gap-2.5 border-b border-[#E8EDF2]"
          style={{ backgroundColor: "var(--brand-primary-soft)" }}
        >
          <Building2 className="w-4 h-4" style={{ color: "var(--brand-primary)" }} />
          <span className="text-sm font-semibold text-slate-800">
            Data Program Studi / Unit
          </span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
            {filtered.length} Total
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
                    <th className="py-2.5 pr-3">No</th>
                    <th className="py-2.5 px-3">Kode Unit</th>
                    <th className="py-2.5 px-3">Nama Program Studi / Unit</th>
                    <th className="py-2.5 px-3">Fakultas</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Diperbarui</th>
                    <th className="py-2.5 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((u, idx) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-3 font-semibold" style={{ color: "var(--brand-primary)" }}>
                        {u.code}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">{u.name}</td>
                      <td className="py-3 px-3 text-slate-600">{u.faculty}</td>
                      <td className="py-3 px-3">
                        <StatusBadge
                          label={u.is_active ? "Aktif" : "Nonaktif"}
                          tone={u.is_active ? "green" : "slate"}
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-400">
                        {formatWibTimestamp(u.updated_at)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="p-1.5 rounded-lg border border-slate-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                          title="Edit Unit"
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
        title={editing ? `Edit Unit (${editing.code})` : "Tambah Program Studi / Unit"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {!editing && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kode Unit (2–24 karakter)
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Contoh: TI"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Program Studi / Unit
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Fakultas / Induk Unit
            </label>
            <input
              type="text"
              required
              value={faculty}
              onChange={(e) => setFaculty(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Unit aktif melayani penilaian kasus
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
              {saving ? "Menyimpan..." : "Simpan Unit"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
