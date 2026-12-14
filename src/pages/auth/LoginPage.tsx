import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useBranding } from "../../context/BrandingContext";
import { useToast } from "../../context/ToastContext";
import { AuthSplitLayout } from "../../components/AuthSplitLayout";
import { BrandLogo, ErrorAlert } from "../../components/ui";

export function LoginPage() {
  const { login } = useAuth();
  const { branding } = useBranding();
  const toast = useToast();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const primary = branding.primary_color || "#15803D";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await login(username.trim(), password);
      if (res.must_change_password) {
        toast.warning(
          "Wajib Ganti Kata Sandi",
          "Silakan buat kata sandi baru untuk melanjutkan.",
        );
        navigate("/force-change-password", { replace: true });
      } else {
        toast.success("Berhasil Masuk", `Selamat datang kembali, ${res.user.full_name}.`);
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal masuk. Periksa kembali kredensial Anda.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      footerText={`${branding.app_name} · Portal Layanan Pendampingan Mahasiswa`}
    >
      <div className="mb-6">
        <BrandLogo size={54} />
      </div>

      <h1 className="text-3xl font-bold text-slate-800">Masuk</h1>
      <p className="text-xs sm:text-sm text-slate-500 mt-1.5">
        Selamat datang di {branding.app_name} · {branding.institution_name}
      </p>
      <div className="h-px bg-slate-200 my-6" />

      {error && (
        <div className="mb-4">
          <ErrorAlert message={error} onClose={() => setError(null)} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-username"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Username
          </label>
          <input
            id="login-username"
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Masukkan username akun Anda"
            className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)] transition"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-slate-700"
            >
              Kata Sandi
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium hover:underline"
              style={{ color: primary }}
            >
              Lupa kata sandi?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 pr-11 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)] transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Tampilkan atau sembunyikan kata sandi"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{ backgroundColor: primary }}
          className="w-full mt-2 py-3 px-4 rounded-xl text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          Masuk ke Portal
        </button>
      </form>
    </AuthSplitLayout>
  );
}
