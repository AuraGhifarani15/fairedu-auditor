import type { FeatureSchemaItem } from "../types/api";

export function formatJakartaClock(now: Date = new Date()): {
  time: string;
  dateLabel: string;
} {
  const time = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(now)
    .replace(".", ":");

  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(now);

  return { time, dateLabel };
}

export function formatWibTimestamp(iso: string | null | undefined): string {
  if (!iso) return "-";
  const normalized = iso.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(iso) ? iso : `${iso}Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return iso;
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(parsed);
  return `${formatted.replace(".", ":")} WIB`;
}

export function formatShortDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export function formatPct(val: number | null | undefined, digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return "-";
  return `${(val * 100).toFixed(digits)}%`;
}

export function formatRoleLabel(role: string): string {
  switch (role) {
    case "staff":
      return "Dosen Wali";
    case "manager_admin":
      return "Admin Pengelola";
    case "system_admin":
      return "Admin Sistem";
    default:
      return role;
  }
}

export function formatDecisionLabel(decision: string): string {
  switch (decision) {
    case "MENUNGGU_PENINJAUAN":
      return "Menunggu Peninjauan";
    case "PERLU_PENDAMPINGAN":
      return "Perlu Pendampingan";
    case "PERLU_EVALUASI_LANJUT":
      return "Perlu Evaluasi Lanjut";
    case "TIDAK_PERLU_PENDAMPINGAN":
      return "Tidak Perlu Pendampingan";
    default:
      return decision;
  }
}

export function formatWorkflowLabel(status: string): string {
  switch (status) {
    case "MENUNGGU_PENINJAUAN":
      return "Menunggu Peninjauan";
    case "DALAM_PENDAMPINGAN":
      return "Dalam Pendampingan";
    case "ESKALASI":
      return "Eskalasi";
    case "SELESAI":
      return "Selesai";
    default:
      return status;
  }
}

export function formatFollowupTypeLabel(actionType: string): string {
  switch (actionType) {
    case "KONSELING_AKADEMIK":
      return "Konseling Akademik";
    case "RUJUKAN_BEASISWA":
      return "Rujukan Beasiswa";
    case "HUBUNGI_WALI":
      return "Hubungi Orang Tua / Wali";
    case "CATATAN_EVALUASI":
      return "Catatan Evaluasi";
    default:
      return actionType;
  }
}

export function formatEditTypeLabel(editType: string): string {
  switch (editType) {
    case "INPUT_CORRECTION":
      return "Koreksi Data Input";
    case "DECISION_OVERRIDE":
      return "Override Keputusan";
    case "REASSIGNMENT":
      return "Pengalihan Dosen Wali";
    case "ARCHIVE_TOGGLE":
      return "Status Arsip";
    default:
      return editType;
  }
}

export function formatModelNameLabel(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("baseline")) return "Model Standar (Baseline)";
  if (lower.includes("reweigh")) return "Pembobotan Data (Reweighing)";
  if (lower.includes("gridsearch")) return "Optimasi Terkendala (GridSearch)";
  return name;
}

export function formatFeatureValue(
  columnName: string,
  val: number,
  schemaByName: Record<string, FeatureSchemaItem>,
): string {
  const spec = schemaByName[columnName];
  if (spec?.options?.length) {
    const opt = spec.options.find((o) => Number(o.value) === Number(val));
    if (opt) return opt.label;
  }
  return String(val);
}

export function computeDarkerHex(hex: string, amount = 0.14): string {
  const clean = hex.replace("#", "");
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return "#166534";
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - amount)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - amount)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - amount)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export function computeSoftHexTint(hex: string): string {
  const clean = hex.replace("#", "");
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return "#E9F7EF";
  const r = Math.round(parseInt(clean.slice(0, 2), 16) * 0.12 + 255 * 0.88);
  const g = Math.round(parseInt(clean.slice(2, 4), 16) * 0.12 + 255 * 0.88);
  const b = Math.round(parseInt(clean.slice(4, 6), 16) * 0.12 + 255 * 0.88);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return `rgba(21, 128, 61, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
