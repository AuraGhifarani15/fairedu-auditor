import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  FilePlus2,
  KeyRound,
  UserCheck,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import {
  ACTIVITY_CHANGED_EVENT,
  formatActivityMeta,
  formatNotifTimeWib,
  getSeenNotifId,
  setSeenNotifId,
  type NotificationTone,
} from "../lib/notifications";
import type { ActivityLog, DashboardSummary, User } from "../types/api";

const TONE_ICON_STYLE: Record<NotificationTone, string> = {
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-rose-50 text-rose-700",
  blue: "bg-sky-50 text-sky-700",
  slate: "bg-slate-100 text-slate-600",
};

function renderActionIcon(action: string) {
  if (action.includes("ASSESSMENT")) {
    return <FilePlus2 className="w-3.5 h-3.5" />;
  }
  if (action.includes("PASSWORD") || action.includes("SESSIONS")) {
    return <KeyRound className="w-3.5 h-3.5" />;
  }
  if (action.includes("PROFILE") || action.includes("STAFF") || action.includes("USER")) {
    return <UserCheck className="w-3.5 h-3.5" />;
  }
  if (action.includes("DECISION") || action.includes("AUDIT")) {
    return <CheckCircle2 className="w-3.5 h-3.5" />;
  }
  return <Bell className="w-3.5 h-3.5" />;
}

function parseUtcMillis(iso: string): number {
  const normalized = iso.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(iso) ? iso : `${iso}Z`;
  const t = new Date(normalized).getTime();
  return Number.isNaN(t) ? 0 : t;
}

export function NotificationBell({
  user,
  onOpen,
}: {
  user: User;
  onOpen?: () => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const lastFetchedAtRef = useRef(0);

  const [open, setOpen] = useState(false);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [seenId, setSeenId] = useState<number>(() => getSeenNotifId(user.id) ?? 0);

  useEffect(() => {
    setSeenId(getSeenNotifId(user.id) ?? 0);
  }, [user.id]);

  const loadNotifications = useCallback(async () => {
    try {
      const [activityRes, summaryRes] = await Promise.all([
        apiRequest<ActivityLog[]>("/api/v1/profile/activity?limit=25"),
        apiRequest<DashboardSummary>("/api/v1/dashboard/summary"),
      ]);
      const filtered = activityRes
        .filter((item) => formatActivityMeta(item).isNotification)
        .slice(0, 12);
      setLogs(filtered);
      setSummary(summaryRes);

      const stored = getSeenNotifId(user.id);
      if (stored === null) {
        const cutoff = Date.now() - 86_400_000;
        let boundary = 0;
        for (const item of filtered) {
          if (parseUtcMillis(item.created_at) < cutoff && item.id > boundary) {
            boundary = item.id;
          }
        }
        setSeenNotifId(user.id, boundary);
        setSeenId(boundary);
      } else {
        setSeenId(stored);
      }
      lastFetchedAtRef.current = Date.now();
    } catch {
      // Abaikan gangguan sementara agar topbar tetap stabil
    }
  }, [user.id]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const handleChanged = () => {
      void loadNotifications();
    };
    window.addEventListener(ACTIVITY_CHANGED_EVENT, handleChanged);
    return () => window.removeEventListener(ACTIVITY_CHANGED_EVENT, handleChanged);
  }, [loadNotifications]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const unreadCount = logs.filter((item) => item.id > seenId).length;
  const latestNotifId = logs.reduce((max, item) => Math.max(max, item.id), seenId);

  const isStaff = user.role === "staff";
  const pendingDecisions = summary?.kpis.pending_decisions || 0;
  const dueFollowups = summary?.kpis.due_followups || 0;
  const pendingCorrections = summary?.kpis.pending_correction_requests || 0;
  const pendingResets = summary?.kpis.pending_password_resets || 0;
  const totalPending = isStaff
    ? pendingDecisions + dueFollowups
    : pendingCorrections + pendingResets;

  const markAllRead = () => {
    setSeenNotifId(user.id, latestNotifId);
    setSeenId(latestNotifId);
  };

  const handleItemClick = (log: ActivityLog, to?: string) => {
    const nextSeen = Math.max(seenId, log.id);
    setSeenNotifId(user.id, nextSeen);
    setSeenId(nextSeen);
    setOpen(false);
    if (to) navigate(to);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const nextOpen = !open;
          if (nextOpen) {
            onOpen?.();
            if (Date.now() - lastFetchedAtRef.current > 30_000) {
              void loadNotifications();
            }
          }
          setOpen(nextOpen);
        }}
        className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
        aria-label="Buka notifikasi"
        aria-expanded={open}
        title="Notifikasi aktivitas dan tugas menunggu"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : totalPending > 0 ? (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white"
          />
        ) : null}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-[#E8EDF2] shadow-xl z-40 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#EEF2F6] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-slate-800">Notifikasi</p>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                  {unreadCount} baru
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-[11px] font-medium text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Tandai dibaca
              </button>
            )}
          </div>

          {totalPending > 0 && (
            <div className="px-4 py-2.5 bg-amber-50/70 border-b border-amber-100 flex flex-wrap gap-2">
              {isStaff ? (
                <>
                  {pendingDecisions > 0 && (
                    <Link
                      to="/cases?decision=MENUNGGU_PENINJAUAN"
                      onClick={() => setOpen(false)}
                      className="text-[11px] font-medium text-amber-800 bg-white border border-amber-200 rounded-lg px-2.5 py-1 hover:bg-amber-50"
                    >
                      {pendingDecisions} kasus menunggu keputusan
                    </Link>
                  )}
                  {dueFollowups > 0 && (
                    <Link
                      to="/dashboard"
                      onClick={() => setOpen(false)}
                      className="text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1 hover:bg-slate-50"
                    >
                      {dueFollowups} jadwal evaluasi dekat
                    </Link>
                  )}
                </>
              ) : (
                <>
                  {pendingCorrections > 0 && (
                    <Link
                      to="/correction-requests"
                      onClick={() => setOpen(false)}
                      className="text-[11px] font-medium text-amber-800 bg-white border border-amber-200 rounded-lg px-2.5 py-1 hover:bg-amber-50"
                    >
                      {pendingCorrections} ajuan koreksi
                    </Link>
                  )}
                  {pendingResets > 0 && (
                    <Link
                      to={user.role === "system_admin" ? "/admin/users" : "/users/staff"}
                      onClick={() => setOpen(false)}
                      className="text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1 hover:bg-slate-50"
                    >
                      {pendingResets} tiket reset sandi
                    </Link>
                  )}
                </>
              )}
            </div>
          )}

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {logs.length === 0 ? (
              <p className="py-8 px-4 text-center text-xs text-slate-400">
                Belum ada notifikasi aktivitas terbaru.
              </p>
            ) : (
              logs.map((log) => {
                const meta = formatActivityMeta(log);
                const isUnread = log.id > seenId;
                return (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => handleItemClick(log, meta.to)}
                    className={`w-full px-4 py-3 text-left flex items-start gap-3 transition-colors hover:bg-slate-50 cursor-pointer ${
                      isUnread ? "bg-emerald-50/40" : ""
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        TONE_ICON_STYLE[meta.tone]
                      }`}
                    >
                      {renderActionIcon(log.action)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800 leading-snug">
                        {meta.title}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {meta.description}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatNotifTimeWib(log.created_at)}
                      </p>
                    </div>
                    {isUnread && (
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full bg-emerald-600 shrink-0 mt-2"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[#EEF2F6] bg-[#FAFBFD] text-center">
            <Link
              to={user.role === "system_admin" ? "/admin/activity-logs" : "/profile"}
              onClick={() => setOpen(false)}
              className="text-[11px] font-semibold text-[var(--brand-primary)] hover:underline"
            >
              Lihat semua riwayat aktivitas
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
