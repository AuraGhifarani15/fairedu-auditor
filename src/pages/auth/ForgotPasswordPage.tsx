import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { apiRequest } from "../../lib/api";
import { useBranding } from "../../context/BrandingContext";
import { useToast } from "../../context/ToastContext";
import { AuthSplitLayout } from "../../components/AuthSplitLayout";
import { BrandLogo, ErrorAlert } from "../../components/ui";

export function ForgotPasswordPage() {
  const { branding } = useBranding();
  const toast = useToast();
  const [username, setUsername] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  const primary = branding.primary_color || "#15803D";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>("/api/v1/auth/forgot-password", {
        method: "POST",
        auth: false,
        body: {
          username: username.trim(),
          note: note.trim() || null,
        },
      });
      setSubmittedMsg(res.message);
      toast.success(
        "Permintaan Terkirim",
        "Ajuan reset kata sandi diteruskan ke administrator.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengirim permintaan pengaturan ulang.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      footerText={`${branding.app_name} · Verifikasi Internal Tanpa Email Publik`}
      heroHeading="Lupa Sandi?"
      heroQuote="“Akses aman lewat verifikasi admin kampus.”"
      heroDescription="Permintaan reset sandi diproses admin pengelola atau admin sistem. Setelah menerima sandi sementara, Anda tinggal membuat sandi baru saat masuk."
    >
      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Kembali ke Halaman Masuk
      </Link>

      <div className="mb-4">
        <BrandLogo size={48} />
      </div>
      <h1 className="text-2xl font-bold text-slate-800">Lupa Kata Sandi</h1>
      <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
        Ajukan permintaan penerbitan kata sandi sementara kepada admin pengelola atau admin sistem.
      </p>
      <div className="h-px bg-slate-200 my-5" />

      {error && (
        <div className="mb-4">
          <ErrorAlert message={error} onClose={() => setError(null)} />
        </div>
      )}

      {submittedMsg ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Permintaan Terkirim
          </div>
          <p className="leading-relaxed">{submittedMsg}</p>
          <p className="text-emerald-700 pt-1">
            Silakan hubungi administrator unit Anda untuk menerima kata sandi sementara.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="forgot-username"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Username Akun
            </label>
            <input
              id="forgot-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: dosen_andi"
              className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)]"
            />
          </div>
          <div>
            <label
              htmlFor="forgot-note"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Catatan Singkat / Kontak Internal (Opsional)
            </label>
            <textarea
              id="forgot-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Unit Teknik Informatika, perlu reset untuk akses perwalian."
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: primary }}
            className="w-full py-3 px-4 rounded-xl text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Kirim Permintaan Reset
          </button>
        </form>
      )}
    </AuthSplitLayout>
  );
}
