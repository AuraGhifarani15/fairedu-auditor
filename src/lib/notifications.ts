import type { ActivityLog } from "../types/api";

export const ACTIVITY_CHANGED_EVENT = "fairedu:activity-changed";

export function emitActivityChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ACTIVITY_CHANGED_EVENT));
  }
}

export type NotificationTone = "green" | "amber" | "red" | "blue" | "slate";

export interface ActivityNotificationMeta {
  title: string;
  description: string;
  tone: NotificationTone;
  to?: string;
  isNotification: boolean;
}

export function formatActivityMeta(log: ActivityLog): ActivityNotificationMeta {
  const target = log.target_id || "-";
  const caseRoute = log.target_id ? `/cases/${log.target_id}` : "/cases";

  switch (log.action) {
    case "ASSESSMENT_CREATED": {
      const prob = log.metadata?.risk_probability;
      const probText =
        typeof prob === "number" ? ` · Risiko ${(prob * 100).toFixed(1)}%` : "";
      return {
        title: "Mendaftarkan kasus baru",
        description: `Kode ${target}${probText}`,
        tone: "green",
        to: caseRoute,
        isNotification: true,
      };
    }
    case "PASSWORD_CHANGED":
      return {
        title: "Kata sandi berhasil diganti",
        description: "Keamanan akun diperbarui dan sesi lama dihentikan.",
        tone: "amber",
        to: "/profile",
        isNotification: true,
      };
    case "PROFILE_UPDATED":
      return {
        title: "Profil akun diperbarui",
        description: "Nama tampilan akun berhasil disimpan.",
        tone: "blue",
        to: "/profile",
        isNotification: true,
      };
    case "HUMAN_DECISION_UPDATED":
      return {
        title: "Keputusan dosen disimpan",
        description: `Kasus ${target}`,
        tone: "green",
        to: caseRoute,
        isNotification: true,
      };
    case "DECISION_OVERRIDDEN":
      return {
        title: "Keputusan kasus diubah",
        description: `Override keputusan pada ${target}`,
        tone: "amber",
        to: caseRoute,
        isNotification: true,
      };
    case "FOLLOWUP_CREATED":
      return {
        title: "Catatan tindak lanjut ditambahkan",
        description: `Kasus ${target}`,
        tone: "blue",
        to: caseRoute,
        isNotification: true,
      };
    case "CORRECTION_REQUEST_CREATED":
      return {
        title: "Ajuan koreksi data dikirim",
        description: "Menunggu peninjauan admin pengelola.",
        tone: "amber",
        to: "/correction-requests",
        isNotification: true,
      };
    case "ASSESSMENT_REVISED":
      return {
        title: "Data kasus direvisi & dihitung ulang",
        description: `Kasus ${target}`,
        tone: "blue",
        to: caseRoute,
        isNotification: true,
      };
    case "ASSESSMENT_REASSIGNED":
      return {
        title: "Kepemilikan kasus dialihkan",
        description: `Kasus ${target}`,
        tone: "blue",
        to: caseRoute,
        isNotification: true,
      };
    case "ASSESSMENT_ARCHIVED":
      return {
        title: "Kasus diarsipkan",
        description: `Kasus ${target}`,
        tone: "slate",
        to: caseRoute,
        isNotification: true,
      };
    case "ASSESSMENT_RESTORED":
      return {
        title: "Kasus dipulihkan dari arsip",
        description: `Kasus ${target}`,
        tone: "green",
        to: caseRoute,
        isNotification: true,
      };
    case "BATCH_ASSESSMENT_UPLOADED":
      return {
        title: "Unggah penilaian massal selesai",
        description: "Data kasus massal berhasil diproses.",
        tone: "green",
        to: "/cases",
        isNotification: true,
      };
    case "STAFF_CREATED":
    case "ADMIN_USER_CREATED":
      return {
        title: "Akun pengguna baru dibuat",
        description: `Username @${target}`,
        tone: "green",
        isNotification: true,
      };
    case "STAFF_UPDATED":
    case "ADMIN_USER_UPDATED":
      return {
        title: "Data akun pengguna diperbarui",
        description: `Username @${target}`,
        tone: "blue",
        isNotification: true,
      };
    case "STAFF_PASSWORD_RESET":
    case "ADMIN_PASSWORD_RESET":
      return {
        title: "Sandi pengguna direset",
        description: `Sandi sementara diterbitkan untuk @${target}`,
        tone: "amber",
        isNotification: true,
      };
    case "SESSIONS_REVOKED":
      return {
        title: "Sesi pengguna dihentikan",
        description: `Username @${target}`,
        tone: "red",
        isNotification: true,
      };
    case "BRANDING_UPDATED":
      return {
        title: "Identitas & logo portal diperbarui",
        description: "Pengaturan tampilan berhasil disimpan.",
        tone: "blue",
        to: "/admin/branding",
        isNotification: true,
      };
    case "AUDIT_EVALUATED":
      return {
        title: "Peninjauan evaluasi model dicatat",
        description: "Tersimpan pada riwayat audit model.",
        tone: "green",
        to: "/audit/mitigation-impact",
        isNotification: true,
      };
    case "REPORT_EXPORTED":
      return {
        title: "Laporan berhasil diekspor",
        description: `Berkas ${target}`,
        tone: "blue",
        to: "/reports",
        isNotification: true,
      };
    case "MASTER_UNIT_CREATED":
    case "MASTER_UNIT_UPDATED":
      return {
        title:
          log.action === "MASTER_UNIT_CREATED"
            ? "Program studi ditambahkan"
            : "Program studi diperbarui",
        description: `Kode ${target}`,
        tone: "blue",
        to: "/master/units",
        isNotification: true,
      };
    case "MASTER_PERIOD_CREATED":
    case "MASTER_PERIOD_UPDATED":
      return {
        title:
          log.action === "MASTER_PERIOD_CREATED"
            ? "Periode akademik ditambahkan"
            : "Periode akademik diperbarui",
        description: `Kode ${target}`,
        tone: "blue",
        to: "/master/periods",
        isNotification: true,
      };
    case "PASSWORD_RESET_REQUESTED":
      return {
        title: "Permintaan reset sandi",
        description: "Tiket reset sandi diterima.",
        tone: "amber",
        isNotification: true,
      };
    case "LOGIN_SUCCESS":
      return {
        title: "Masuk ke sistem",
        description: "Login berhasil.",
        tone: "slate",
        isNotification: false,
      };
    case "LOGIN_FAILED":
      return {
        title: "Percobaan masuk gagal",
        description: `Username @${target}`,
        tone: "red",
        isNotification: false,
      };
    case "LOGOUT":
      return {
        title: "Keluar dari sistem",
        description: "Sesi diakhiri.",
        tone: "slate",
        isNotification: false,
      };
    default:
      return {
        title: log.action,
        description: target,
        tone: "slate",
        isNotification: true,
      };
  }
}

function getJakartaDayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatNotifTimeWib(iso: string): string {
  if (!iso) return "-";
  const normalized = iso.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(iso) ? iso : `${iso}Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return iso;

  const hhmm = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(parsed)
    .replace(".", ":");

  const mins = Math.floor((Date.now() - parsed.getTime()) / 60000);
  if (mins < 1) {
    return `Baru saja · ${hhmm} WIB`;
  }
  if (mins < 60) {
    return `${mins} menit lalu · ${hhmm} WIB`;
  }
  if (getJakartaDayKey(parsed) === getJakartaDayKey(new Date())) {
    return `Hari ini · ${hhmm} WIB`;
  }
  const datePart = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
  }).format(parsed);
  return `${datePart} · ${hhmm} WIB`;
}

export function getSeenNotifId(userId: number): number | null {
  try {
    const raw = localStorage.getItem(`fairedu_notif_seen_${userId}`);
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function setSeenNotifId(userId: number, id: number): void {
  try {
    localStorage.setItem(`fairedu_notif_seen_${userId}`, String(id));
  } catch {
    // Abaikan kegagalan storage pada mode privat terbatas
  }
}
