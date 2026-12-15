import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, UserCheck } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatRoleLabel, formatWibTimestamp } from "../lib/format";
import { formatActivityMeta } from "../lib/notifications";
import type { ActivityLog, User } from "../types/api";
import { ErrorAlert, LoadingBlock, StatusBadge } from "../components/ui";

export function ProfilePage() {
  const { user, refreshProfile, applySession } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [savingName, setSavingName] = useState(false);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivity = useCallback(async () => {
    try {
      const data = await apiRequest<ActivityLog[]>("/api/v1/profile/activity?limit=10");
      setLogs(data);
    } catch {
      // Abaikan jika gagal memuat riwayat sementara
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    if (user?.full_name) setFullName(user.full_name);
    void loadActivity();
  }, [user?.full_name, loadActivity]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavingName(true);
    try {
      await apiRequest<User>("/api/v1/profile/me", {
        method: "PATCH",
        body: { full_name: fullName.trim() },
      });
      await refreshProfile();
      await loadActivity();
      toast.success("Nama Berhasil Diubah", `Nama tampilan diperbarui menjadi ${fullName.trim()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui profil.");
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    setSavingPwd(true);
    try {
      const res = await apiRequest<{
        message: string;
        access_token: string;
        user: User;
      }>("/api/v1/profile/change-password", {
        method: "POST",
        body: { old_password: oldPassword, new_password: newPassword },
      });
      applySession(res.access_token, res.user);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await loadActivity();
      toast.success("Kata Sandi Berhasil Diubah", "Seluruh sesi lama telah dihentikan secara aman.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengganti kata sandi.");
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Profil & Keamanan Akun</h1>
          <p className="text-xs text-slate-500 mt-1">
            Username: <strong>@{user?.username}</strong> · Peran:{" "}
            <strong>{user ? formatRoleLabel(user.role) : "-"}</strong> · Unit:{" "}
            <strong>{user?.unit_name || "Lintas Unit"}</strong>
          </p>
        </div>
        <StatusBadge label="Akun Aktif" tone="green" />
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <form
          onSubmit={handleSaveName}
          className="bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <UserCheck className="w-4 h-4 text-[var(--brand-primary)]" />
            Informasi Profil
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Tampilan Lengkap
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          <button
            type="submit"
            disabled={savingName}
            style={{ backgroundColor: "var(--brand-primary)" }}
            className="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer"
          >
            {savingName ? "Menyimpan..." : "Simpan Nama"}
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <KeyRound className="w-4 h-4 text-[var(--brand-primary)]" />
            Ganti Kata Sandi
          </div>
          <input
            type="password"
            required
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            placeholder="Kata sandi saat ini"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Kata sandi baru (min. 8 karakter, huruf + angka)"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi kata sandi baru"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <button
            type="submit"
            disabled={savingPwd}
            style={{ backgroundColor: "var(--brand-primary)" }}
            className="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer"
          >
            {savingPwd ? "Memproses..." : "Perbarui Kata Sandi"}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5">
        <h2 className="text-sm font-semibold text-slate-800 mb-3">
          10 Aktivitas Terakhir Akun Saya
        </h2>
        {loadingLogs ? (
          <LoadingBlock />
        ) : !logs.length ? (
          <p className="text-xs text-slate-400">Belum ada riwayat aktivitas.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                  <th className="py-2 pr-3">Waktu (WIB)</th>
                  <th className="py-2 px-3">Aktivitas</th>
                  <th className="py-2 px-3">Target</th>
                  <th className="py-2 pl-3">Alamat IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((row) => {
                  const meta = formatActivityMeta(row);
                  return (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">
                        {formatWibTimestamp(row.created_at)}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">{meta.title}</td>
                      <td className="py-2.5 px-3 text-slate-600">{meta.description}</td>
                      <td className="py-2.5 pl-3 text-slate-400">{row.ip_address || "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
