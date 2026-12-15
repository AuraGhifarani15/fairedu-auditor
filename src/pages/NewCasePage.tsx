import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, FilePlus2, Loader2 } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDecisionLabel, formatPct } from "../lib/format";
import type {
  AcademicPeriod,
  AcademicUnit,
  Assessment,
  HumanDecision,
  SchemaResponse,
  User,
} from "../types/api";
import {
  FeatureFormSections,
  buildDefaultFeatureValues,
  validateFeatureValuesClient,
} from "../components/FeatureFormSections";
import {
  ErrorAlert,
  InfoBanner,
  LoadingBlock,
  ShapFactorsChart,
  StatusBadge,
} from "../components/ui";

export function NewCasePage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "manager_admin" || user?.role === "system_admin";

  const [schemaData, setSchemaData] = useState<SchemaResponse | null>(null);
  const [units, setUnits] = useState<AcademicUnit[]>([]);
  const [staffUsers, setStaffUsers] = useState<User[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [unitId, setUnitId] = useState<number | "">("");
  const [periodId, setPeriodId] = useState<number | "">("");
  const [assignedToId, setAssignedToId] = useState<number | "">("");
  const [features, setFeatures] = useState<Record<string, number>>({});

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Assessment | null>(null);

  // Keputusan cepat di layar yang sama
  const [decision, setDecision] = useState<Exclude<HumanDecision, "MENUNGGU_PENINJAUAN">>(
    "PERLU_PENDAMPINGAN",
  );
  const [decisionNote, setDecisionNote] = useState("");
  const [savingDecision, setSavingDecision] = useState(false);
  const [decisionSaved, setDecisionSaved] = useState(false);

  useEffect(() => {
    const loadAll = async () => {
      try {
        const [schemaRes, unitsRes, periodsRes] = await Promise.all([
          apiRequest<SchemaResponse>("/api/v1/schema"),
          apiRequest<AcademicUnit[]>("/api/v1/master/units?active_only=true"),
          apiRequest<AcademicPeriod[]>("/api/v1/master/periods"),
        ]);
        setSchemaData(schemaRes);
        setFeatures(buildDefaultFeatureValues(schemaRes.features));
        setUnits(unitsRes);

        const defaultUnit =
          unitsRes.find((u) => u.id === user?.unit_id)?.id ?? unitsRes[0]?.id ?? "";
        const activePeriod =
          periodsRes.find((p) => p.is_active)?.id ?? periodsRes[0]?.id ?? "";
        setUnitId(defaultUnit);
        setPeriodId(activePeriod);

        if (isAdmin) {
          const staffEndpoint =
            user?.role === "system_admin"
              ? "/api/v1/admin/users?role=staff&is_active=true"
              : "/api/v1/manage/staff";
          const st = await apiRequest<User[]>(staffEndpoint);
          setStaffUsers(st.filter((s) => s.is_active));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat skema formulir.");
      } finally {
        setLoadingInit(false);
      }
    };
    void loadAll();
  }, [isAdmin, user?.role, user?.unit_id]);

  const handleFeatureChange = (col: string, nextVal: number) => {
    setFeatures((prev) => ({ ...prev, [col]: nextVal }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schemaData) return;
    setError(null);
    setDecisionSaved(false);

    const clientErr = validateFeatureValuesClient(features, schemaData.features);
    if (clientErr) {
      setError(clientErr);
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiRequest<Assessment>("/api/v1/assess", {
        method: "POST",
        body: {
          case_code: null,
          features,
          top_k_shap: 4,
          unit_id: unitId === "" ? null : Number(unitId),
          period_id: periodId === "" ? null : Number(periodId),
          assigned_to_user_id:
            isAdmin && assignedToId !== "" ? Number(assignedToId) : null,
        },
      });
      setResult(created);
      toast.success(
        "Kasus Berhasil Terdaftar",
        `Kode kasus ${created.case_code} berhasil dinilai (${formatPct(created.risk_probability, 1)}).`,
      );
      setDecision(
        created.prediction === 1 ? "PERLU_PENDAMPINGAN" : "TIDAK_PERLU_PENDAMPINGAN",
      );
      setDecisionNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses penilaian kasus.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result || decisionSaved || savingDecision) return;
    setError(null);
    setSavingDecision(true);
    try {
      const updated = await apiRequest<Assessment>(
        `/api/v1/assessments/${result.case_code}/decision`,
        {
          method: "PATCH",
          body: { decision, note: decisionNote.trim() },
        },
      );
      setResult(updated);
      setDecisionSaved(true);
      toast.success(
        "Keputusan Berhasil Disimpan",
        `Keputusan awal kasus ${updated.case_code} telah diperbarui.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan keputusan dosen.");
    } finally {
      setSavingDecision(false);
    }
  };

  if (loadingInit) return <LoadingBlock label="Menyiapkan formulir penilaian..." />;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5">
        <h1 className="text-lg font-bold text-slate-800">Penilaian Kasus Mahasiswa Baru</h1>
        <p className="text-xs text-slate-500 mt-1">
          Masukkan data akademik awal Semester 1 untuk membantu prioritas pendampingan.
        </p>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Form Kiri */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11.5px] font-medium text-slate-700 mb-1">
                Program Studi
              </label>
              <select
                value={unitId}
                onChange={(e) => setUnitId(Number(e.target.value))}
                disabled={!isAdmin && user?.unit_id != null}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white disabled:bg-slate-50"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} — {u.name}
                  </option>
                ))}
              </select>
            </div>

            {isAdmin && (
              <div>
                <label className="block text-[11.5px] font-medium text-slate-700 mb-1">
                  Tugaskan ke Dosen Wali
                </label>
                <select
                  value={assignedToId}
                  onChange={(e) =>
                    setAssignedToId(e.target.value ? Number(e.target.value) : "")
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">Diri Sendiri ({user?.full_name})</option>
                  {staffUsers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.unit_code || "-"})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {schemaData && (
            <FeatureFormSections
              schema={schemaData.features}
              values={features}
              onChange={handleFeatureChange}
            />
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: "var(--brand-primary)" }}
            className="w-full py-2.5 px-4 rounded-xl text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FilePlus2 className="w-4 h-4" />
            )}
            Analisis & Simpan Penilaian
          </button>
        </form>

        {/* Panel Hasil Analisis Kanan */}
        <div className="xl:col-span-5 space-y-4">
          {!result ? (
            <div className="bg-white rounded-2xl border border-[#E8EDF2] p-6 text-center">
              <p className="text-sm font-semibold text-slate-700">Panel Hasil Analisis</p>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Isi data akademik di sebelah kiri lalu klik{" "}
                <strong>Analisis & Simpan Penilaian</strong> untuk melihat skor risiko, faktor pemicu utama, dan mencatat keputusan pendampingan.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-400">Kode Kasus Tersimpan</p>
                  <p className="text-base font-bold text-slate-800">{result.case_code}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Catat kode ini di daftar perwalian Anda agar mudah dicocokkan dengan mahasiswanya.
                  </p>
                </div>
                <StatusBadge
                  label={
                    result.prediction === 1 ? "Prioritas Pendampingan" : "Risiko Rendah"
                  }
                  tone={result.prediction === 1 ? "red" : "green"}
                />
              </div>

              {result.requires_manual_verification && (
                <InfoBanner
                  title="Perlu Verifikasi Dosen Wali"
                  description="Skor di bawah bersifat estimasi awal. Tinjau kondisi mahasiswa secara langsung sebelum menetapkan langkah pendampingan."
                />
              )}

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-600">Skor Risiko</span>
                  <span className="text-base font-bold text-slate-800 tabular-nums">
                    {formatPct(result.risk_probability, 1)}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      result.prediction === 1 ? "bg-rose-500" : "bg-emerald-600"
                    }`}
                    style={{ width: `${Math.min(100, Math.round(result.risk_probability * 100))}%` }}
                  />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-800">
                  Faktor Utama yang Memengaruhi Penilaian
                </h3>
                <p className="text-[11px] text-slate-400 mb-2">
                  Merah = mendorong risiko lebih tinggi · Hijau = membantu menurunkan risiko
                </p>
                <ShapFactorsChart factors={result.top_factors} />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold text-slate-800 mb-3">
                  Tetapkan Keputusan Awal Dosen Wali
                </h3>
                {decisionSaved ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3 text-xs text-emerald-900">
                    <div className="flex items-center gap-2 font-semibold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      Keputusan Awal Sudah Tersimpan
                    </div>
                    <div className="bg-white/80 border border-emerald-200/80 rounded-lg px-3 py-2.5 space-y-1">
                      <p>
                        <span className="text-slate-500">Keputusan:</span>{" "}
                        <strong className="text-slate-800">
                          {formatDecisionLabel(result.human_decision)}
                        </strong>
                      </p>
                      <p>
                        <span className="text-slate-500">Catatan:</span>{" "}
                        <span className="text-slate-700">{result.decision_note || "-"}</span>
                      </p>
                    </div>
                    <p className="text-[11px] text-emerald-800/90 leading-relaxed">
                      Catatan dan keputusan awal sudah dikunci. Untuk mengubah keputusan atau menambah tindak lanjut, buka melalui Daftar Kasus.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <Link
                        to={`/cases/${result.case_code}`}
                        style={{ backgroundColor: "var(--brand-primary)" }}
                        className="px-3.5 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95"
                      >
                        Buka Detail Kasus
                      </Link>
                      <Link
                        to="/cases"
                        className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-medium text-emerald-800 hover:bg-emerald-100/60"
                      >
                        Ke Daftar Kasus
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveDecision} className="space-y-3">
                    <select
                      value={decision}
                      onChange={(e) =>
                        setDecision(
                          e.target.value as Exclude<HumanDecision, "MENUNGGU_PENINJAUAN">,
                        )
                      }
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="PERLU_PENDAMPINGAN">Perlu Pendampingan</option>
                      <option value="PERLU_EVALUASI_LANJUT">Perlu Evaluasi Lanjut</option>
                      <option value="TIDAK_PERLU_PENDAMPINGAN">Tidak Perlu Pendampingan</option>
                    </select>
                    <textarea
                      rows={2}
                      required
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      placeholder="Tuliskan alasan singkat atau rencana tindak lanjut..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={savingDecision}
                        style={{ backgroundColor: "var(--brand-primary)" }}
                        className="flex-1 py-2 px-3 rounded-xl text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
                      >
                        {savingDecision ? "Menyimpan..." : "Simpan Keputusan"}
                      </button>
                      <Link
                        to={`/cases/${result.case_code}`}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Detail Kasus
                      </Link>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
