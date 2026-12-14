import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Users } from "lucide-react";
import { apiRequest } from "../../lib/api";
import type { RoleMatrixItem } from "../../types/api";
import { ErrorAlert, LoadingBlock, StatusBadge } from "../../components/ui";

const SECTION_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  asesmen: "Penilaian & Kasus",
  akun: "Profil & Keamanan",
  administrasi: "Administrasi",
  evaluasi_model: "Evaluasi & Laporan Model",
  data_master_dan_staf: "Data Master & Dosen Wali",
  operasional_dan_evaluasi: "Operasional & Evaluasi",
  manajemen_pengguna: "Manajemen Pengguna",
  pengaturan_dan_sistem: "Pengaturan & Integritas Sistem",
};

export function AdminRolesPage() {
  const [roles, setRoles] = useState<RoleMatrixItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<RoleMatrixItem[]>("/api/v1/admin/roles")
      .then(setRoles)
      .catch((err) => setError(err instanceof Error ? err.message : "Gagal memuat matriks role."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Memuat matriks hak akses..." />;
  if (error) return <ErrorAlert message={error} />;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Matriks Role & Hak Akses</h1>
          <p className="text-xs text-slate-500 mt-1">
            Sistem menerapkan tepat 3 peran baku yang terisolasi di lapisan API dan database.
          </p>
        </div>
        <Link
          to="/admin/users"
          style={{ backgroundColor: "var(--brand-primary)" }}
          className="px-4 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5"
        >
          <Users className="w-3.5 h-3.5" />
          Kelola Akun Pengguna
        </Link>
      </div>

      <div className="space-y-4">
        {roles.map((r) => (
          <div
            key={r.role}
            className="bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary)",
                  }}
                >
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-800">
                    {r.label}{" "}
                    <span className="font-mono text-xs font-normal text-slate-400">
                      ({r.role})
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500">{r.description}</p>
                </div>
              </div>
              <StatusBadge
                label={`${r.active_user_count} Pengguna Aktif`}
                tone="green"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(r.permissions).map(([groupKey, perms]) => (
                <div
                  key={groupKey}
                  className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-3.5 space-y-2"
                >
                  <p className="text-xs font-semibold text-slate-800">
                    {SECTION_LABELS[groupKey] || groupKey}
                  </p>
                  {perms.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">Tidak memiliki akses</p>
                  ) : (
                    <ul className="space-y-1.5 text-[11px] text-slate-600">
                      {perms.map((p) => (
                        <li key={p} className="flex items-start gap-1.5">
                          <span className="text-emerald-600 font-bold">✓</span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
