import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

type ToastTone = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
  durationMs: number;
}

interface ToastApi {
  success: (title: string, description?: string, durationMs?: number) => void;
  error: (title: string, description?: string, durationMs?: number) => void;
  warning: (title: string, description?: string, durationMs?: number) => void;
  info: (title: string, description?: string, durationMs?: number) => void;
}

const ToastContext = createContext<ToastApi>({
  success: () => {},
  error: () => {},
  warning: () => {},
  info: () => {},
});

const TONE_CONFIG: Record<
  ToastTone,
  {
    iconBg: string;
    iconColor: string;
    barColor: string;
    borderColor: string;
    Icon: typeof CheckCircle2;
  }
> = {
  success: {
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-700",
    barColor: "bg-emerald-600",
    borderColor: "border-emerald-200",
    Icon: CheckCircle2,
  },
  error: {
    iconBg: "bg-rose-100",
    iconColor: "text-rose-700",
    barColor: "bg-rose-600",
    borderColor: "border-rose-200",
    Icon: AlertCircle,
  },
  warning: {
    iconBg: "bg-amber-100",
    iconColor: "text-amber-700",
    barColor: "bg-amber-500",
    borderColor: "border-amber-200",
    Icon: AlertTriangle,
  },
  info: {
    iconBg: "bg-sky-100",
    iconColor: "text-sky-700",
    barColor: "bg-sky-600",
    borderColor: "border-sky-200",
    Icon: Info,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (tone: ToastTone, title: string, description?: string, durationMs = 4000) => {
      const id = nextIdRef.current++;
      setItems((prev) => {
        const next = [...prev, { id, tone, title, description, durationMs }];
        if (next.length > 3) {
          const dropped = next[0];
          const droppedTimer = timersRef.current.get(dropped.id);
          if (droppedTimer !== undefined) {
            window.clearTimeout(droppedTimer);
            timersRef.current.delete(dropped.id);
          }
          return next.slice(-3);
        }
        return next;
      });

      const timer = window.setTimeout(() => {
        timersRef.current.delete(id);
        setItems((prev) => prev.filter((item) => item.id !== id));
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (title, description, durationMs) =>
        push("success", title, description, durationMs),
      error: (title, description, durationMs) =>
        push("error", title, description, durationMs),
      warning: (title, description, durationMs) =>
        push("warning", title, description, durationMs),
      info: (title, description, durationMs) =>
        push("info", title, description, durationMs),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/* Kontainer Toast / Snackbar di Bawah Tengah Layar */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] flex flex-col items-center gap-2.5 w-[calc(100%-2rem)] max-w-md pointer-events-none"
      >
        {items.map((item) => {
          const cfg = TONE_CONFIG[item.tone];
          const IconComponent = cfg.Icon;
          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto w-full bg-white rounded-2xl border ${cfg.borderColor} shadow-[0_12px_32px_rgba(15,23,42,0.14)] overflow-hidden animate-toast-in`}
            >
              <div className="px-4 py-3.5 flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${cfg.iconBg} ${cfg.iconColor}`}
                >
                  <IconComponent className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-800 leading-snug">
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
                  aria-label="Tutup notifikasi"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="h-[3px] w-full bg-slate-100">
                <div
                  className={`h-full ${cfg.barColor}`}
                  style={{
                    animation: `toast-progress ${item.durationMs}ms linear forwards`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  return useContext(ToastContext);
}
