import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Archive,
  ArrowLeft,
  ArrowRightLeft,
  Calendar,
  Edit3,
  FileEdit,
  History,
  MessageSquarePlus,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  formatDecisionLabel,
  formatEditTypeLabel,
  formatFeatureValue,
  formatFollowupTypeLabel,
  formatPct,
  formatWibTimestamp,
  formatWorkflowLabel,
} from "../lib/format";
import type {
  Assessment,
  AssessmentRevision,
  CaseFollowup,
  FeatureSchemaItem,
  FollowupActionType,
  HumanDecision,
  SchemaResponse,
  User,
  WorkflowStatus,
} from "../types/api";
import {
  FeatureFormSections,
  featureLabel,
  formatNumberId,
  parseNumberId,
  validateFeatureValuesClient,
} from "../components/FeatureFormSections";
import { AlertSirenIcon } from "../components/icons";
import {
  ErrorAlert,
  InfoBanner,
  LoadingBlock,
  Modal,
  ShapFactorsChart,
  StatusBadge,
} from "../components/ui";

export function CaseDetailPage() {
  const { caseCode } = useParams<{ caseCode: string }>();
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "manager_admin" || user?.role === "system_admin";

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [schema, setSchema] = useState<FeatureSchemaItem[]>([]);
  const [followups, setFollowups] = useState<CaseFollowup[]>([]);
  const [revisions, setRevisions] = useState<AssessmentRevision[]>([]);
  const [staffUsers, setStaffUsers] = useState<User[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"followups" | "revisions">("followups");

  // Keputusan HITL
  const [decision, setDecision] = useState<Exclude<HumanDecision, "MENUNGGU_PENINJAUAN">>(
    "PERLU_PENDAMPINGAN",
  );
  const [workflowStatus, setWorkflowStatus] = useState<WorkflowStatus>("DALAM_PENDAMPINGAN");
  const [decisionNote, setDecisionNote] = useState("");
  const [savingDecision, setSavingDecision] = useState(false);

  // Followup baru
  const [fuAction, setFuAction] = useState<FollowupActionType>("KONSELING_AKADEMIK");
  const [fuNote, setFuNote] = useState("");
  const [fuDate, setFuDate] = useState("");
  const [savingFu, setSavingFu] = useState(false);

  // Modal Koreksi (Staff)
  const [corrOpen, setCorrOpen] = useState(false);
  const [corrField, setCorrField] = useState("");
  const [corrDraft, setCorrDraft] = useState("");
  const [corrReason, setCorrReason] = useState("");
  const [savingCorr, setSavingCorr] = useState(false);

  // Modal Edit Input (Admin)
  const [editOpen, setEditOpen] = useState(false);
  const [editFeatures, setEditFeatures] = useState<Record<string, number>>({});
  const [editReason, setEditReason] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Modal Reassign & Archive (Admin)
  const [reassignOpen, setReassignOpen] = useState(false);
  const [reassignUserId, setReassignUserId] = useState<number | "">("");
  const [reassignReason, setReassignReason] = useState("");
  const [savingReassign, setSavingReassign] = useState(false);

  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveReason, setArchiveReason] = useState("");
  const [savingArchive, setSavingArchive] = useState(false);

  const loadAll = useCallback(async () => {
    if (!caseCode) return;
    setLoading(true);
    setError(null);
    try {
      const [caseRes, schemaRes, fuRes, revRes] = await Promise.all([
        apiRequest<Assessment>(`/api/v1/assessments/${caseCode}`),
        apiRequest<SchemaResponse>("/api/v1/schema"),
        apiRequest<CaseFollowup[]>(`/api/v1/assessments/${caseCode}/followups`),
        apiRequest<AssessmentRevision[]>(`/api/v1/assessments/${caseCode}/revisions`),
      ]);
      setAssessment(caseRes);
      setSchema(schemaRes.features);
      setFollowups(fuRes);
      setRevisions(revRes);

      if (caseRes.human_decision !== "MENUNGGU_PENINJAUAN") {
        setDecision(caseRes.human_decision);
      } else {
        setDecision(
          caseRes.prediction === 1 ? "PERLU_PENDAMPINGAN" : "TIDAK_PERLU_PENDAMPINGAN",
        );
      }
      setWorkflowStatus(caseRes.workflow_status);
      setDecisionNote(caseRes.decision_note || "");
      setEditFeatures(caseRes.features);

      if (isAdmin) {
        const listUrl =
          user?.role === "system_admin"
            ? "/api/v1/admin/users?is_active=true"
            : "/api/v1/manage/staff";
        const staffRes = await apiRequest<User[]>(listUrl);
        setStaffUsers(staffRes.filter((u) => u.is_active));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat detail kasus.");
    } finally {
      setLoading(false);
    }
  }, [caseCode, isAdmin, user?.role]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSaveDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessment) return;
    setError(null);
    setSavingDecision(true);
    try {
      const updated = await apiRequest<Assessment>(
        `/api/v1/assessments/${assessment.case_code}/decision`,
        {
          method: "PATCH",
          body: {
            decision,
            workflow_status: workflowStatus,
            note: decisionNote.trim(),
          },
        },
      );
      setAssessment(updated);
      toast.success(
        "Keputusan Berhasil Disimpan",
        `Keputusan kasus ${updated.case_code} telah diperbarui.`,
      );
      const revs = await apiRequest<AssessmentRevision[]>(
        `/api/v1/assessments/${assessment.case_code}/revisions`,
      );
      setRevisions(revs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan keputusan.");
    } finally {
      setSavingDecision(false);
    }
  };

  const handleAddFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessment) return;
    setError(null);
    setSavingFu(true);
    try {
      await apiRequest<CaseFollowup>(
        `/api/v1/assessments/${assessment.case_code}/followups`,
        {
          method: "POST",
          body: {
            action_type: fuAction,
            note: fuNote.trim(),
            next_review_date: fuDate || null,
          },
        },
      );
      setFuNote("");
      setFuDate("");
      const fuRes = await apiRequest<CaseFollowup[]>(
        `/api/v1/assessments/${assessment.case_code}/followups`,
      );
      setFollowups(fuRes);
      toast.success(
        "Tindak Lanjut Dicatat",
        `Catatan pendampingan untuk ${assessment.case_code} telah ditambahkan.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah tindak lanjut.");
    } finally {
      setSavingFu(false);
    }
  };

  const openCorrectionModal = () => {
    if (!assessment || !schema.length) return;
    const first = schema[0];
    setCorrField(first.column_name);
    setCorrDraft(formatNumberId(assessment.features[first.column_name] ?? first.default_value));
    setCorrReason("");
    setCorrOpen(true);
  };

  const handleSubmitCorrectionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessment) return;
    const selected = schema.find((s) => s.column_name === corrField);
    if (!selected) return;

    const label = featureLabel(selected);
    const parsed = selected.dtype === "category" ? Number(corrDraft) : parseNumberId(corrDraft);
    if (Number.isNaN(parsed)) {
      setError(`"${label}" wajib diisi dengan angka.`);
      return;
    }
    if ((selected.dtype === "int" || selected.dtype === "category") && !Number.isInteger(parsed)) {
      setError(`"${label}" harus berupa bilangan bulat (tanpa koma).`);
      return;
    }
    if (parsed < selected.min || parsed > selected.max) {
      setError(
        `"${label}" harus di antara ${formatNumberId(selected.min)} dan ${formatNumberId(selected.max)}.`,
      );
      return;
    }
    const candidateFeatures = { ...assessment.features, [corrField]: parsed };
    const enrolled = candidateFeatures["Curricular units 1st sem (enrolled)"] ?? 0;
    const approved = candidateFeatures["Curricular units 1st sem (approved)"] ?? 0;
    if (approved > enrolled) {
      setError(
        `Mata kuliah lulus (${approved}) tidak boleh lebih banyak dari mata kuliah diambil (${enrolled}).`,
      );
      return;
    }

    setError(null);
    setSavingCorr(true);
    try {
      await apiRequest("/api/v1/correction-requests", {
        method: "POST",
        body: {
          case_code: assessment.case_code,
          requested_changes: { [corrField]: parsed },
          reason: corrReason.trim(),
        },
      });
      setCorrOpen(false);
      setCorrReason("");
      toast.success(
        "Ajuan Koreksi Terkirim",
        "Permintaan koreksi telah masuk antrean admin pengelola.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim ajuan koreksi.");
    } finally {
      setSavingCorr(false);
    }
  };

  const handleAdminEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessment) return;
    const clientErr = validateFeatureValuesClient(editFeatures, schema);
    if (clientErr) {
      setError(clientErr);
      return;
    }
    setError(null);
    setSavingEdit(true);
    try {
      await apiRequest<Assessment>(
        `/api/v1/manage/assessments/${assessment.case_code}`,
        {
          method: "PUT",
          body: {
            features: editFeatures,
            reason: editReason.trim(),
          },
        },
      );
      setEditOpen(false);
      setEditReason("");
      toast.success(
        "Data Kasus Diperbarui",
        "Skor risiko dihitung ulang otomatis dan revisi telah tercatat.",
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan edit kasus.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleReassignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessment || reassignUserId === "") return;
    setError(null);
    setSavingReassign(true);
    try {
      await apiRequest(`/api/v1/manage/assessments/${assessment.case_code}/assign`, {
        method: "PATCH",
        body: {
          assigned_to_user_id: Number(reassignUserId),
          reason: reassignReason.trim(),
        },
      });
      setReassignOpen(false);
      setReassignReason("");
      toast.success(
        "Kepemilikan Dialihkan",
        `Kasus ${assessment.case_code} telah dipindahkan ke dosen wali tujuan.`,
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengalihkan kasus.");
    } finally {
      setSavingReassign(false);
    }
  };

  const handleArchiveToggle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessment) return;
    setError(null);
    setSavingArchive(true);
    try {
      await apiRequest(`/api/v1/manage/assessments/${assessment.case_code}/archive`, {
        method: "PATCH",
        body: {
          is_archived: !assessment.is_archived,
          reason: archiveReason.trim(),
        },
      });
      setArchiveOpen(false);
      setArchiveReason("");
      toast.success(
        assessment.is_archived ? "Kasus Dipulihkan" : "Kasus Diarsipkan",
        assessment.is_archived
          ? `Kasus ${assessment.case_code} kembali aktif.`
          : `Kasus ${assessment.case_code} dipindahkan ke arsip.`,
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status arsip.");
    } finally {
      setSavingArchive(false);
    }
  };

  if (loading) return <LoadingBlock label="Memuat detail kasus..." />;
  if (error && !assessment) return <ErrorAlert message={error} />;
  if (!assessment) return null;

  const schemaByName: Record<string, FeatureSchemaItem> = {};
  for (const s of schema) schemaByName[s.column_name] = s;
  const selectedCorrSchema = schemaByName[corrField];

  return (
    <div className="space-y-5">
      {/* Header Aksi Kasus */}
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/cases"
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-bold text-slate-800">{assessment.case_code}</h1>
              <StatusBadge
                label={`${formatPct(assessment.risk_probability)} · ${assessment.prediction === 1 ? "Prioritas Pendampingan" : "Risiko Rendah"}`}
                tone={assessment.prediction === 1 ? "red" : "green"}
                icon={
                  assessment.prediction === 1 ? (
                    <AlertSirenIcon className="w-3.5 h-3.5 shrink-0" />
                  ) : undefined
                }
              />
              <StatusBadge
                label={formatWorkflowLabel(assessment.workflow_status)}
                tone={assessment.workflow_status === "SELESAI" ? "green" : "blue"}
              />
              {assessment.is_archived && <StatusBadge label="Diarsipkan" tone="slate" />}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Unit: <strong>{assessment.unit_name || "-"}</strong> · Periode:{" "}
              <strong>{assessment.period_name || "-"}</strong> · Dosen Wali:{" "}
              <strong>{assessment.assigned_to_name || "-"}</strong> · Revisi:{" "}
              <strong>{assessment.revision_count}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user?.role === "staff" && (
            <button
              type="button"
              onClick={openCorrectionModal}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <FileEdit className="w-3.5 h-3.5" />
              Ajukan Koreksi Data
            </button>
          )}
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditFeatures(assessment.features);
                  setEditReason("");
                  setEditOpen(true);
                }}
                style={{ backgroundColor: "var(--brand-primary)" }}
                className="px-3.5 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Input Kasus
              </button>
              <button
                type="button"
                onClick={() => {
                  setReassignUserId(assessment.assigned_to_user_id);
                  setReassignReason("");
                  setReassignOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Alihkan Staf
              </button>
              <button
                type="button"
                onClick={() => {
                  setArchiveReason("");
                  setArchiveOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" />
                {assessment.is_archived ? "Pulihkan" : "Arsipkan"}
              </button>
            </>
          )}
        </div>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      {assessment.requires_manual_verification && (
        <InfoBanner
          title="Perlu Verifikasi Dosen Wali"
          description="Skor di bawah bersifat estimasi awal Semester 1. Keputusan pendampingan ditetapkan oleh dosen wali atau pengelola."
        />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Kiri: SHAP & Profil 10 Fitur */}
        <div className="xl:col-span-6 space-y-5">
          <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-800">
              Faktor Utama yang Memengaruhi Penilaian
            </h2>
            <p className="text-[11px] text-slate-400">
              Merah = mendorong risiko lebih tinggi · Hijau = membantu menurunkan risiko
            </p>
            <ShapFactorsChart factors={assessment.top_factors} />
          </div>

          <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5">
            <h2 className="text-sm font-semibold text-slate-800 mb-3">
              Data Akademik & Administrasi Semester 1 (Anonim)
            </h2>
            <div className="divide-y divide-slate-100 text-xs">
              {schema.map((s) => (
                <div
                  key={s.column_name}
                  className="py-2.5 flex items-center justify-between gap-4"
                >
                  <span className="text-slate-600">{s.label_id}</span>
                  <span className="font-semibold text-slate-800 tabular-nums text-right">
                    {formatFeatureValue(
                      s.column_name,
                      assessment.features[s.column_name],
                      schemaByName,
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Kanan: Keputusan + Tabs Tindak Lanjut & Revisi */}
        <div className="xl:col-span-6 space-y-5">
          <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-800">
                {isAdmin && assessment.human_decision !== "MENUNGGU_PENINJAUAN"
                  ? "Keputusan & Override Pengelola"
                  : "Keputusan Dosen Wali"}
              </h2>
              <StatusBadge
                label={formatDecisionLabel(assessment.human_decision)}
                tone={
                  assessment.human_decision === "PERLU_PENDAMPINGAN"
                    ? "red"
                    : assessment.human_decision === "TIDAK_PERLU_PENDAMPINGAN"
                      ? "green"
                      : "amber"
                }
              />
            </div>

            <form onSubmit={handleSaveDecision} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Keputusan Pendampingan
                  </label>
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
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Status Alur Kerja
                  </label>
                  <select
                    value={workflowStatus}
                    onChange={(e) => setWorkflowStatus(e.target.value as WorkflowStatus)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="MENUNGGU_PENINJAUAN">Menunggu Peninjauan</option>
                    <option value="DALAM_PENDAMPINGAN">Dalam Pendampingan</option>
                    <option value="ESKALASI">Eskalasi</option>
                    <option value="SELESAI">Selesai</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Catatan / Alasan Keputusan (Wajib)
                </label>
                <textarea
                  rows={2}
                  required
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder="Tuliskan pertimbangan atau rencana pendampingan mahasiswa..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>

              <button
                type="submit"
                disabled={savingDecision}
                style={{ backgroundColor: "var(--brand-primary)" }}
                className="px-4 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {savingDecision ? "Menyimpan..." : "Simpan Keputusan"}
              </button>
            </form>
          </div>

          {/* Tab Timeline Tindak Lanjut & Riwayat Revisi */}
          <div className="bg-white rounded-2xl border border-[#E8EDF2] overflow-hidden">
            <div className="px-5 pt-3 border-b border-slate-100 flex items-center gap-6 text-xs font-medium">
              <button
                type="button"
                onClick={() => setActiveTab("followups")}
                className={`pb-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "followups"
                    ? "border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-700"
                }`}
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                Timeline Pendampingan ({followups.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("revisions")}
                className={`pb-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "revisions"
                    ? "border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-700"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Riwayat Revisi ({revisions.length})
              </button>
            </div>

            <div className="p-5">
              {activeTab === "followups" ? (
                <div className="space-y-5">
                  <form
                    onSubmit={handleAddFollowup}
                    className="p-3.5 rounded-xl bg-[#FAFBFD] border border-[#E8EDF2] space-y-3"
                  >
                    <p className="text-xs font-semibold text-slate-700">
                      Tambah Catatan Pendampingan
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <select
                        value={fuAction}
                        onChange={(e) => setFuAction(e.target.value as FollowupActionType)}
                        className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="KONSELING_AKADEMIK">Konseling Akademik</option>
                        <option value="RUJUKAN_BEASISWA">Rujukan Beasiswa</option>
                        <option value="HUBUNGI_WALI">Hubungi Orang Tua / Wali</option>
                        <option value="CATATAN_EVALUASI">Catatan Evaluasi</option>
                      </select>
                      <div className="relative">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="date"
                          value={fuDate}
                          onChange={(e) => setFuDate(e.target.value)}
                          title="Jadwal evaluasi berikutnya (opsional)"
                          className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                        />
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={fuNote}
                      onChange={(e) => setFuNote(e.target.value)}
                      placeholder="Ringkasan hasil pertemuan atau langkah pendampingan..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                    />
                    <button
                      type="submit"
                      disabled={savingFu}
                      style={{ backgroundColor: "var(--brand-primary)" }}
                      className="px-3.5 py-1.5 rounded-xl text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
                    >
                      {savingFu ? "Menyimpan..." : "Catat Tindak Lanjut"}
                    </button>
                  </form>

                  {followups.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">
                      Belum ada catatan tindak lanjut untuk kasus ini.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {followups.map((f) => (
                        <div
                          key={f.id}
                          className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/60 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-800">
                              {formatFollowupTypeLabel(f.action_type)}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {formatWibTimestamp(f.created_at)}
                            </span>
                          </div>
                          <p className="text-slate-600 leading-relaxed">{f.note}</p>
                          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                            <span>Oleh: {f.author_name || "-"}</span>
                            {f.next_review_date && (
                              <span>Evaluasi berikut: {f.next_review_date}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : revisions.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Belum ada riwayat revisi atau pengalihan pada kasus ini.
                </p>
              ) : (
                <div className="space-y-3">
                  {revisions.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-xl border border-slate-200 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge
                          label={`Revisi #${rev.revision_number} · ${formatEditTypeLabel(rev.edit_type)}`}
                          tone="blue"
                        />
                        <span className="text-[11px] text-slate-400">
                          {formatWibTimestamp(rev.created_at)}
                        </span>
                      </div>
                      <p className="text-slate-700">
                        <strong>Alasan:</strong> {rev.reason}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Oleh: {rev.edited_by_name || "-"} · Estimasi Risiko:{" "}
                        <strong>{formatPct(rev.before_snapshot.risk_probability)}</strong> →{" "}
                        <strong>{formatPct(rev.after_snapshot.risk_probability)}</strong> ·
                        Keputusan: {formatDecisionLabel(rev.before_snapshot.human_decision)} →{" "}
                        {formatDecisionLabel(rev.after_snapshot.human_decision)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Staff: Ajukan Koreksi Data */}
      <Modal
        open={corrOpen}
        title="Ajukan Koreksi Data Input Kasus"
        onClose={() => setCorrOpen(false)}
      >
        <form onSubmit={handleSubmitCorrectionRequest} className="space-y-4">
          <p className="text-xs text-slate-500 leading-relaxed">
            Ajuan ini akan ditinjau oleh admin pengelola sebelum mengubah angka input dan menghitung ulang skor risiko.
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Pilih Kolom yang Perlu Dikoreksi
            </label>
            <select
              value={corrField}
              onChange={(e) => {
                const col = e.target.value;
                setCorrField(col);
                setCorrDraft(formatNumberId(assessment.features[col] ?? 0));
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              {schema.map((s) => (
                <option key={s.column_name} value={s.column_name}>
                  {featureLabel(s)} (saat ini: {assessment.features[s.column_name]})
                </option>
              ))}
            </select>
          </div>
          {selectedCorrSchema && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nilai Baru
              </label>
              {selectedCorrSchema.dtype === "category" && selectedCorrSchema.options ? (
                <select
                  value={Number(corrDraft)}
                  onChange={(e) => setCorrDraft(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  {selectedCorrSchema.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <input
                    type="text"
                    inputMode={selectedCorrSchema.dtype === "float" ? "decimal" : "numeric"}
                    autoComplete="off"
                    value={corrDraft}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const pattern =
                        selectedCorrSchema.dtype === "float" ? /^\d*([.,]\d*)?$/ : /^\d*$/;
                      if (pattern.test(raw)) setCorrDraft(raw);
                    }}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 tabular-nums"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Rentang yang diterima: {formatNumberId(selectedCorrSchema.min)}–
                    {formatNumberId(selectedCorrSchema.max)}
                    {selectedCorrSchema.dtype === "float"
                      ? " (desimal boleh pakai koma atau titik)"
                      : ""}
                  </p>
                </>
              )}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alasan Koreksi (Wajib)
            </label>
            <textarea
              rows={2}
              required
              value={corrReason}
              onChange={(e) => setCorrReason(e.target.value)}
              placeholder="Contoh: Kesalahan input nilai rata-rata dari transkrip."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCorrOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingCorr}
              style={{ backgroundColor: "var(--brand-primary)" }}
              className="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer"
            >
              {savingCorr ? "Mengirim..." : "Kirim Ajuan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Admin: Edit 10 Fitur + Re-inferensi */}
      <Modal
        open={editOpen}
        title={`Edit Data Input — ${assessment.case_code}`}
        onClose={() => setEditOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleAdminEditSubmit} className="space-y-4">
          <p className="text-xs text-slate-500">
            Skor probabilitas risiko tidak dapat diedit secara manual. Menyimpan perubahan data akan memicu perhitungan ulang model secara otomatis dan mencatat jejak revisi.
          </p>
          <FeatureFormSections
            schema={schema}
            values={editFeatures}
            onChange={(col, v) => setEditFeatures((p) => ({ ...p, [col]: v }))}
            compact
          />
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alasan Revisi Data (Wajib)
            </label>
            <textarea
              rows={2}
              required
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="Contoh: Pemutakhiran sesuai data akademik resmi."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              style={{ backgroundColor: "var(--brand-primary)" }}
              className="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer"
            >
              {savingEdit ? "Memproses..." : "Simpan & Hitung Ulang"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Admin: Reassign */}
      <Modal
        open={reassignOpen}
        title={`Alihkan Kepemilikan — ${assessment.case_code}`}
        onClose={() => setReassignOpen(false)}
      >
        <form onSubmit={handleReassignSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Dosen Wali Tujuan
            </label>
            <select
              value={reassignUserId}
              onChange={(e) => setReassignUserId(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              {staffUsers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} (@{s.username})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alasan Pengalihan (Wajib)
            </label>
            <textarea
              rows={2}
              required
              value={reassignReason}
              onChange={(e) => setReassignReason(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReassignOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingReassign}
              style={{ backgroundColor: "var(--brand-primary)" }}
              className="px-4 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {savingReassign ? "Menyimpan..." : "Simpan Pengalihan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Admin: Archive */}
      <Modal
        open={archiveOpen}
        title={
          assessment.is_archived
            ? `Pulihkan Kasus ${assessment.case_code}`
            : `Arsipkan Kasus ${assessment.case_code}`
        }
        onClose={() => setArchiveOpen(false)}
      >
        <form onSubmit={handleArchiveToggle} className="space-y-4">
          <p className="text-xs text-slate-500">
            Data kasus tidak dihapus permanen dari basis data demi menjaga jejak audit.
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alasan {assessment.is_archived ? "Pemulihan" : "Pengarsipan"} (Wajib)
            </label>
            <textarea
              rows={2}
              required
              value={archiveReason}
              onChange={(e) => setArchiveReason(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setArchiveOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingArchive}
              style={{ backgroundColor: "var(--brand-primary)" }}
              className="px-4 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {savingArchive
                ? "Memproses..."
                : assessment.is_archived
                  ? "Pulihkan Kasus"
                  : "Arsipkan Kasus"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
