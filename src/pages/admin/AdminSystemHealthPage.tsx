import { useEffect, useState } from "react";
import { CheckCircle2, Cpu, Database, ShieldCheck } from "lucide-react";
import { apiRequest } from "../../lib/api";
import type { SystemHealth } from "../../types/api";
import {
  ErrorAlert,
  InfoBanner,
  KpiCard,
  LoadingBlock,
  StatusBadge,
} from "../../components/ui";

export function AdminSystemHealthPage() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<SystemHealth>("/api/v1/admin/system-health")
      .then(setHealth)
      .catch((err) => setError(err instanceof Error ? err.message : "Gagal memuat kesehatan sistem."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock label="Memeriksa integritas sistem..." />;
  if (error) return <ErrorAlert message={error} />;
  if (!health) return null;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">
            Kesehatan & Integritas Teknis Sistem
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Pemantauan koneksi basis data, verifikasi integritas SHA-256 berkas model ML, dan populasi seluruh tabel inti.
          </p>
        </div>
        <StatusBadge
          label={health.artifact_hash_valid ? "Integritas Terverifikasi" : "Hash Tidak Cocok"}
          tone={health.artifact_hash_valid ? "green" : "red"}
        />
      </div>

      {health.using_dev_jwt_secret && (
        <InfoBanner
          title="JWT Secret Pengembangan Terdeteksi"
          description="Setel environment variable JWT_SECRET_KEY yang acak dan kuat sebelum menayangkan server backend di lingkungan produksi."
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title="Koneksi Database"
          value={health.database_ok ? "Terhubung" : "Terputus"}
          subtitle={`Dialek: ${health.database_dialect.toUpperCase()}`}
          icon={<Database className="w-5 h-5" />}
          tone={health.database_ok ? "green" : "red"}
        />
        <KpiCard
          title="Verifikasi Artefak ML"
          value={health.artifact_hash_valid ? "Valid" : "Mismatch"}
          subtitle={`Model aktif: ${health.active_model_name}`}
          icon={<ShieldCheck className="w-5 h-5" />}
          tone={health.artifact_hash_valid ? "green" : "red"}
        />
        <KpiCard
          title="Runtime Backend"
          value={`Python ${health.python_version}`}
          subtitle="FastAPI + SQLModel"
          icon={<Cpu className="w-5 h-5" />}
          tone="blue"
        />
      </div>

      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Sidik Jari Integritas Artefak (SHA-256)
        </div>
        <p className="font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-700 break-all">
          {health.artifact_hash}
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5">
        <h2 className="text-sm font-semibold text-slate-800 mb-3">
          Populasi Baris 12 Tabel Inti Database
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {Object.entries(health.table_counts).map(([tableName, count]) => (
            <div
              key={tableName}
              className="p-3 rounded-xl border border-slate-200 bg-[#FAFBFD] flex items-center justify-between"
            >
              <span className="font-mono text-slate-600">{tableName}</span>
              <span className="font-bold text-slate-800 tabular-nums">
                {count.toLocaleString("id-ID")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
