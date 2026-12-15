import React, { useEffect } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, Info, Loader2, X } from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useBranding } from "../context/BrandingContext";
import type { TopFactor } from "../types/api";

export function BrandLogo({ size = 40 }: { size?: number }) {
  const { branding } = useBranding();
  if (branding.logo_data_uri) {
    return (
      <img
        src={branding.logo_data_uri}
        alt={branding.app_name}
        style={{ width: size, height: size }}
        className="rounded-xl object-contain shrink-0"
      />
    );
  }
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      style={{ width: size, height: size }}
      className="shrink-0"
      aria-label={branding.app_name}
    >
      <rect x="2" y="2" width="60" height="60" rx="15" fill={branding.primary_color || "#15803D"} />
      <circle cx="32" cy="15.5" r="2.7" fill="#FFFFFF" />
      <line x1="32" y1="18" x2="32" y2="40" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="18" y1="21.5" x2="46" y2="21.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M 15.5 30 A 4 4 0 0 0 23.5 30 Z" fill="#FFFFFF" />
      <path d="M 40.5 30 A 4 4 0 0 0 48.5 30 Z" fill="#FFFFFF" />
      <path d="M 16 37.5 Q 24 34.5 31.2 38.2 L 31.2 48.8 Q 24 45.2 16 48 Z" fill="#FFFFFF" />
      <path d="M 48 37.5 Q 40 34.5 32.8 38.2 L 32.8 48.8 Q 40 45.2 48 48 Z" fill="rgba(255,255,255,0.84)" />
    </svg>
  );
}

const BADGE_STYLES: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-rose-50 text-rose-700 border-rose-200",
  blue: "bg-sky-50 text-sky-700 border-sky-200",
  slate: "bg-slate-100 text-slate-600 border-slate-200",
};

export function StatusBadge({
  label,
  tone = "slate",
  icon,
}: {
  label: string;
  tone?: "green" | "amber" | "red" | "blue" | "slate";
  icon?: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${BADGE_STYLES[tone]}`}
    >
      {icon}
      {label}
    </span>
  );
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon,
  tone = "green",
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  tone?: "green" | "amber" | "red" | "blue" | "slate";
}) {
  const iconToneMap: Record<string, string> = {
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-rose-50 text-rose-700",
    blue: "bg-sky-50 text-sky-700",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <div className="bg-white border border-[#E8EDF2] rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
        <p className="text-2xl font-bold text-slate-800 mt-1 tabular-nums">{value}</p>
        {subtitle && <p className="text-[11px] text-slate-400 mt-1">{subtitle}</p>}
      </div>
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconToneMap[tone]}`}
      >
        {icon}
      </div>
    </div>
  );
}

export function LoadingBlock({ label = "Memuat data..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-12 text-slate-500 text-sm">
      <Loader2 className="w-4 h-4 animate-spin text-[var(--brand-primary)]" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorAlert({
  message,
  onClose,
}: {
  message: string | null;
  onClose?: () => void;
}) {
  if (!message) return null;
  return (
    <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm flex items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
        <span>{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-rose-500 hover:text-rose-700 shrink-0"
          aria-label="Tutup pesan"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function InfoBanner({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
      <Info className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-amber-800 mt-0.5 leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[#E8EDF2] rounded-2xl p-8 text-center">
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="text-xs text-slate-500 mt-1.5 max-w-lg mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
    >
      <div
        className={`bg-white rounded-2xl border border-[#E8EDF2] shadow-xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="px-5 py-4 border-b border-[#E8EDF2] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function PaginationBar({
  total,
  limit,
  offset,
  onPageChange,
}: {
  total: number;
  limit: number;
  offset: number;
  onPageChange: (nextOffset: number) => void;
}) {
  const start = total === 0 ? 0 : offset + 1;
  const end = Math.min(total, offset + limit);
  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-xs text-slate-500">
      <span>
        Menampilkan <strong className="text-slate-700">{start}</strong> hingga{" "}
        <strong className="text-slate-700">{end}</strong> dari{" "}
        <strong className="text-slate-700">{total}</strong> data
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(0, offset - limit))}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Sebelumnya
        </button>
        <span className="px-2.5 py-1 rounded-lg font-semibold bg-amber-500 text-white">
          {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={offset + limit >= total}
          onClick={() => onPageChange(offset + limit)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
        >
          Selanjutnya
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ShapFactorsChart({ factors }: { factors: TopFactor[] }) {
  if (!factors.length) {
    return <p className="text-xs text-slate-400 py-4">Belum ada rincian faktor pemicu.</p>;
  }
  const chartData = factors.map((f) => ({
    name: f.label_id.length > 36 ? `${f.label_id.slice(0, 34)}...` : f.label_id,
    fullName: f.label_id,
    impact: Number(f.shap_value.toFixed(4)),
    value: f.feature_value,
  }));

  return (
    <div className="w-full h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
        >
          <XAxis type="number" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis
            type="category"
            dataKey="name"
            width={185}
            tick={{ fontSize: 11, fill: "#334155" }}
          />
          <ReferenceLine x={0} stroke="#CBD5E1" strokeWidth={1.5} />
          <Tooltip
            formatter={(v: unknown) => [
              Number(v) > 0
                ? `+${Number(v).toFixed(3)} (Mendorong risiko lebih tinggi)`
                : `${Number(v).toFixed(3)} (Membantu menurunkan risiko)`,
              "Kontribusi",
            ]}
          />
          <Bar dataKey="impact" radius={[4, 4, 4, 4]}>
            {chartData.map((entry, idx) => (
              <Cell
                key={idx}
                fill={entry.impact > 0 ? "#E11D48" : "#15803D"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
