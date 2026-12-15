import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CalendarRange,
  ChevronDown,
  ClipboardList,
  Database,
  FileCheck2,
  FileEdit,
  FilePlus2,
  FileSpreadsheet,
  FileUp,
  GitCompare,
  HeartPulse,
  LayoutGrid,
  LogOut,
  Menu,
  Palette,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useBranding } from "../context/BrandingContext";
import { formatJakartaClock, formatRoleLabel } from "../lib/format";
import { apiRequest } from "../lib/api";
import type { DashboardSummary, UserRole } from "../types/api";
import { BrandLogo } from "../components/ui";

interface NavChild {
  label: string;
  to: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  roles: UserRole[];
  to?: string;
  children?: NavChild[];
}

const NAV_ITEMS: NavGroup[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    to: "/dashboard",
    icon: <LayoutGrid className="w-4 h-4" />,
    roles: ["staff", "manager_admin", "system_admin"],
  },
  {
    id: "new-case",
    label: "Penilaian Kasus",
    to: "/cases/new",
    icon: <FilePlus2 className="w-4 h-4" />,
    roles: ["staff", "manager_admin", "system_admin"],
  },
  {
    id: "cases",
    label: "Daftar Kasus",
    to: "/cases",
    icon: <ClipboardList className="w-4 h-4" />,
    roles: ["staff", "manager_admin", "system_admin"],
  },
  {
    id: "simulator",
    label: "Simulator Intervensi",
    to: "/simulator",
    icon: <SlidersHorizontal className="w-4 h-4" />,
    roles: ["staff", "manager_admin", "system_admin"],
  },
  {
    id: "corrections",
    label: "Ajuan Koreksi",
    to: "/correction-requests",
    icon: <FileEdit className="w-4 h-4" />,
    roles: ["staff", "manager_admin", "system_admin"],
  },
  {
    id: "batch-reports",
    label: "Layanan & Laporan",
    icon: <FileSpreadsheet className="w-4 h-4" />,
    roles: ["manager_admin", "system_admin"],
    children: [
      {
        label: "Unggah Massal CSV",
        to: "/cases/batch-upload",
        icon: <FileUp className="w-3.5 h-3.5" />,
        roles: ["manager_admin", "system_admin"],
      },
      {
        label: "Ekspor Laporan",
        to: "/reports",
        icon: <FileCheck2 className="w-3.5 h-3.5" />,
        roles: ["manager_admin", "system_admin"],
      },
    ],
  },
  {
    id: "audit",
    label: "Evaluasi Model",
    icon: <BarChart3 className="w-4 h-4" />,
    roles: ["manager_admin", "system_admin"],
    children: [
      {
        label: "Evaluasi Model",
        to: "/audit/model-evaluation",
        icon: <BarChart3 className="w-3.5 h-3.5" />,
        roles: ["manager_admin", "system_admin"],
      },
      {
        label: "Dampak & Riwayat",
        to: "/audit/mitigation-impact",
        icon: <GitCompare className="w-3.5 h-3.5" />,
        roles: ["manager_admin", "system_admin"],
      },
    ],
  },
  {
    id: "master",
    label: "Data Master",
    icon: <Database className="w-4 h-4" />,
    roles: ["manager_admin", "system_admin"],
    children: [
      {
        label: "Program Studi / Unit",
        to: "/master/units",
        icon: <Building2 className="w-3.5 h-3.5" />,
        roles: ["manager_admin", "system_admin"],
      },
      {
        label: "Periode Akademik",
        to: "/master/periods",
        icon: <CalendarRange className="w-3.5 h-3.5" />,
        roles: ["manager_admin", "system_admin"],
      },
    ],
  },
  {
    id: "staff-users",
    label: "Manajemen Dosen Wali",
    to: "/users/staff",
    icon: <Users className="w-4 h-4" />,
    roles: ["manager_admin"],
  },
  {
    id: "admin-users",
    label: "Manajemen Akun",
    to: "/admin/users",
    icon: <Users className="w-4 h-4" />,
    roles: ["system_admin"],
  },
  {
    id: "admin-settings",
    label: "Pengaturan Sistem",
    icon: <Settings className="w-4 h-4" />,
    roles: ["system_admin"],
    children: [
      {
        label: "Identitas & Logo",
        to: "/admin/branding",
        icon: <Palette className="w-3.5 h-3.5" />,
        roles: ["system_admin"],
      },
      {
        label: "Manajemen Role",
        to: "/admin/roles",
        icon: <ShieldCheck className="w-3.5 h-3.5" />,
        roles: ["system_admin"],
      },
      {
        label: "Log Aktivitas",
        to: "/admin/activity-logs",
        icon: <Activity className="w-3.5 h-3.5" />,
        roles: ["system_admin"],
      },
      {
        label: "Kesehatan Sistem",
        to: "/admin/system-health",
        icon: <HeartPulse className="w-3.5 h-3.5" />,
        roles: ["system_admin"],
      },
    ],
  },
];

const ROUTE_SUBTITLES: Array<[RegExp, string]> = [
  [/^\/dashboard/, "Dashboard Operasional"],
  [/^\/cases\/new/, "Penilaian Kasus Baru"],
  [/^\/cases\/batch-upload/, "Unggah Penilaian Massal"],
  [/^\/cases\/.+/, "Detail Kasus & Pendampingan"],
  [/^\/cases/, "Daftar Kasus Pendampingan"],
  [/^\/simulator/, "Simulator Intervensi (What-If)"],
  [/^\/correction-requests/, "Antrean Ajuan Koreksi"],
  [/^\/audit\/model-evaluation/, "Evaluasi & Audit Model"],
  [/^\/audit\/mitigation-impact/, "Dampak Mitigasi & Riwayat Evaluasi"],
  [/^\/reports/, "Pusat Ekspor Laporan"],
  [/^\/master\/units/, "Data Program Studi / Unit"],
  [/^\/master\/periods/, "Data Periode Akademik"],
  [/^\/users\/staff/, "Manajemen Akun Dosen Wali"],
  [/^\/admin\/users/, "Manajemen Pengguna & Tiket"],
  [/^\/admin\/branding/, "Identitas & Tampilan Portal"],
  [/^\/admin\/roles/, "Matriks Role & Hak Akses"],
  [/^\/admin\/activity-logs/, "Log Aktivitas Sistem"],
  [/^\/admin\/system-health/, "Kesehatan & Integritas Sistem"],
  [/^\/profile/, "Profil & Keamanan Akun"],
];

function getRouteSubtitle(pathname: string): string {
  for (const [pattern, title] of ROUTE_SUBTITLES) {
    if (pattern.test(pathname)) return title;
  }
  return "Portal Akademik";
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const { branding } = useBranding();
  const location = useLocation();
  const navigate = useNavigate();

  const [clock, setClock] = useState(() => formatJakartaClock());
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    "batch-reports": true,
    audit: true,
    master: true,
    "admin-settings": true,
  });
  const [notifCount, setNotifCount] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(formatJakartaClock()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user) return;
    apiRequest<DashboardSummary>("/api/v1/dashboard/summary")
      .then((res) => {
        if (user.role === "staff") {
          setNotifCount(
            (res.kpis.pending_decisions || 0) + (res.kpis.due_followups || 0),
          );
        } else {
          setNotifCount(
            (res.kpis.pending_correction_requests || 0) +
              (res.kpis.pending_password_resets || 0),
          );
        }
      })
      .catch(() => {});
  }, [user, location.pathname]);

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const initials = user.full_name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || "")
    .join("");

  const toggleGroup = (id: string) =>
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const navContent = (
    <div className="flex flex-col h-full">
      {/* Widget Jam & Tanggal WIB (sesuai referensi sidebar) */}
      <div className="px-5 pt-6 pb-4 text-center border-b border-[#EEF2F6]">
        <p className="text-3xl font-bold tracking-tight text-slate-800 tabular-nums">
          {clock.time}
        </p>
        <p className="text-xs text-slate-400 mt-1">{clock.dateLabel} · WIB</p>
      </div>

      {/* Menu Navigasi Hierarkis */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1 text-[13px]">
        {visibleNav.map((group) => {
          if (group.to) {
            return (
              <NavLink
                key={group.id}
                to={group.to}
                end={group.to === "/cases"}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-colors ${
                    isActive
                      ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-semibold border border-[var(--brand-primary-border)]"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
                  }`
                }
              >
                {group.icon}
                <span className="truncate">{group.label}</span>
              </NavLink>
            );
          }

          const children = (group.children || []).filter((c) =>
            c.roles.includes(user.role),
          );
          if (!children.length) return null;
          const isAnyChildActive = children.some((c) =>
            location.pathname.startsWith(c.to),
          );
          const isExpanded = openGroups[group.id] ?? isAnyChildActive;

          return (
            <div key={group.id} className="space-y-1 pt-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-colors ${
                  isAnyChildActive
                    ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  {group.icon}
                  <span className="truncate">{group.label}</span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    isExpanded ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isExpanded && (
                <div className="ml-5 pl-3 border-l border-slate-200 space-y-1">
                  {children.map((child) => (
                    <NavLink
                      key={child.to}
                      to={child.to}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] transition-colors ${
                          isActive
                            ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-semibold"
                            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                        }`
                      }
                    >
                      {child.icon}
                      <span className="truncate">{child.label}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer Sidebar: Profil Saya */}
      <div className="p-3.5 border-t border-[#EEF2F6]">
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] transition-colors ${
              isActive
                ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-semibold"
                : "text-slate-600 hover:bg-slate-50 font-medium"
            }`
          }
        >
          <UserCircle className="w-4 h-4" />
          <span>Profil & Keamanan</span>
        </NavLink>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      {/* Topbar Putih */}
      <header className="h-16 bg-white border-b border-[#E8EDF2] px-4 lg:px-6 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Buka navigasi"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size={38} />
            <div className="h-7 w-px bg-slate-200 hidden sm:block" />
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold text-slate-800 tracking-tight truncate uppercase">
                {branding.app_name}
              </p>
              <p
                className="text-[11px] font-medium truncate"
                style={{ color: "var(--brand-primary)" }}
              >
                {getRouteSubtitle(location.pathname)}
              </p>
            </div>
          </div>
        </div>

        {/* Kanan Topbar: Notifikasi & Profil */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              navigate(user.role === "staff" ? "/cases" : "/correction-requests")
            }
            className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors"
            title={
              user.role === "staff"
                ? "Kasus yang menunggu keputusan Anda dan jadwal tindak lanjut yang jatuh tempo"
                : "Permintaan koreksi data dan permintaan reset sandi yang menunggu diproses"
            }
          >
            <Bell className="w-5 h-5" />
            {notifCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {notifCount > 99 ? "99+" : notifCount}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((p) => !p)}
              className="flex items-center gap-2.5 pl-2 pr-1.5 py-1 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-slate-800 leading-tight">
                  {user.full_name}
                </p>
                <p className="text-[11px] text-amber-600 font-medium leading-tight">
                  {formatRoleLabel(user.role)}
                  {user.unit_code ? ` · ${user.unit_code}` : ""}
                </p>
              </div>
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                style={{ backgroundColor: "var(--brand-primary)" }}
              >
                {initials || "FE"}
              </div>
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl border border-[#E8EDF2] shadow-lg py-1.5 z-40">
                <button
                  type="button"
                  onClick={() => navigate("/profile")}
                  className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <UserCircle className="w-4 h-4 text-slate-400" />
                  Profil & Ganti Sandi
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="w-full px-4 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Keluar dari Sistem
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Body: Sidebar + Main Content */}
      <div className="flex-1 flex relative">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:block w-64 shrink-0 pt-3">
          <div className="sticky top-[76px] h-[calc(100vh-88px)] bg-white rounded-tr-3xl border-t border-r border-[#E8EDF2] shadow-[0_2px_12px_rgba(15,23,42,0.04)] overflow-hidden">
            {navContent}
          </div>
        </aside>

        {/* Sidebar Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative w-64 bg-white h-full shadow-xl z-50">
              {navContent}
            </div>
          </div>
        )}

        {/* Konten Utama */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 flex flex-col">
          <div className="flex-1">
            <Outlet />
          </div>
          <footer className="mt-8 pt-4 text-center text-[11px] text-slate-400">
            {branding.app_name} · {branding.institution_name} · Layanan Pendampingan Akademik
          </footer>
        </main>
      </div>
    </div>
  );
}
