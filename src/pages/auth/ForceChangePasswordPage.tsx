import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Loader2, LogOut } from "lucide-react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { BrandLogo, ErrorAlert } from "../../components/ui";
import type { User } from "../../types/api";

interface ChangePasswordResponse {
  message: string;
  access_token: string;
  user: User;
}

export function ForceChangePasswordPage() {
  const { user, applySession, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<ChangePasswordResponse>("/api/v1/profile/change-password", {
        method: "POST",
        body: { old_password: oldPassword, new_password: newPassword },
      });
      applySession(res.access_token, res.user);
      toast.success("Kata Sandi Diperbarui", "Anda kini dapat mengakses portal dengan kata sandi baru.");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengganti kata sandi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E8EDF2] shadow-sm p-8">
        <div className="flex items-center justify-between mb-6">
          <BrandLogo size={40} />
          <button
            type="button"
            onClick={() => void logout()}
            className="text-xs font-medium text-slate-500 hover:text-rose-600 flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>

        <div className="flex items-center gap-2 text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs mb-4">
          <KeyRound className="w-4 h-4 shrink-0" />
          <span>
            Halo <strong>{user?.full_name}</strong>, Anda wajib mengganti kata sandi sementara sebelum melanjutkan.
          </span>
        </div>

        <h1 className="text-lg font-bold text-slate-800">Buat Kata Sandi Baru</h1>
        <p className="text-xs text-slate-500 mt-1 mb-5">
          Minimal 8 karakter dengan kombinasi huruf dan angka.
        </p>

        {error && (
          <div className="mb-4">
            <ErrorAlert message={error} onClose={() => setError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kata Sandi Sementara Saat Ini
            </label>
            <input
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kata Sandi Baru
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ulangi Kata Sandi Baru
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: "var(--brand-primary)" }}
            className="w-full py-2.5 px-4 rounded-xl text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Simpan Kata Sandi & Masuk
          </button>
        </form>
      </div>
    </div>
  );
}
