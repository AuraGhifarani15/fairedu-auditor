import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  Edit3,
  KeyRound,
  LogOut,
  Plus,
  Users,
  X,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import { formatRoleLabel, formatWibTimestamp } from "../lib/format";
import type {
  AcademicUnit,
  PasswordResetTicket,
  User,
  UserRole,
} from "../types/api";
import { ErrorAlert, LoadingBlock, Modal, StatusBadge } from "../components/ui";

export function UsersManagementPage({ mode }: { mode: "manager" | "admin" }) {
  const toast = useToast();
  const isSysAdmin = mode === "admin";
  const usersEndpoint = isSysAdmin ? "/api/v1/admin/users" : "/api/v1/manage/staff";
  const resetsEndpoint = isSysAdmin
    ? "/api/v1/admin/password-resets"
    : "/api/v1/manage/password-resets";

  const [tab, setTab] = useState<"users" | "resets">("users");
  const [users, setUsers] = useState<User[]>([]);
  const [tickets, setTickets] = useState<PasswordResetTicket[]>([]);
  const [units, setUnits] = useState<AcademicUnit[]>([]);
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal Tambah/Edit Akun
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<UserRole>("staff");
  const [unitId, setUnitId] = useState<string>("");
  const [isActive, setIsActive] = useState(true);
  const [savingUser, setSavingUser] = useState(false);

  // Modal Sandi Sementara 1x
  const [tempPwdInfo, setTempPwdInfo] = useState<{
    username: string;
    password: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const userUrl =
        isSysAdmin && roleFilter ? `${usersEndpoint}?role=${roleFilter}` : usersEndpoint;
      const [uRes, tRes, unitRes] = await Promise.all([
        apiRequest<User[]>(userUrl),
        apiRequest<PasswordResetTicket[]>(resetsEndpoint),
        apiRequest<AcademicUnit[]>("/api/v1/master/units"),
      ]);
      setUsers(uRes);
      setTickets(tRes);
      setUnits(unitRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat manajemen pengguna.");
    } finally {
      setLoading(false);
    }
  }, [isSysAdmin, resetsEndpoint, roleFilter, usersEndpoint]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreateModal = () => {
    setEditingUser(null);
    setUsername("");
    setFullName("");
    setRole("staff");
    setUnitId(units[0] ? String(units[0].id) : "");
    setIsActive(true);
    setUserModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setUsername(u.username);
    setFullName(u.full_name);
    setRole(u.role);
    setUnitId(u.unit_id ? String(u.unit_id) : "");
    setIsActive(u.is_active);
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavingUser(true);
    try {
      if (editingUser) {
        const patchUrl = isSysAdmin
          ? `/api/v1/admin/users/${editingUser.id}`
          : `/api/v1/manage/staff/${editingUser.id}`;
        const bodyPayload = isSysAdmin
          ? {
              full_name: fullName.trim(),
              role,
              unit_id: unitId ? Number(unitId) : null,
              is_active: isActive,
            }
          : {
              full_name: fullName.trim(),
              unit_id: unitId ? Number(unitId) : undefined,
              is_active: isActive,
            };
        await apiRequest(patchUrl, { method: "PATCH", body: bodyPayload });
        toast.success("Akun Diperbarui", `Data akun ${editingUser.username} berhasil disimpan.`);
      } else {
        const bodyPayload = isSysAdmin
          ? {
              username: username.trim(),
              full_name: fullName.trim(),
              role,
              unit_id: unitId ? Number(unitId) : null,
            }
          : {
              username: username.trim(),
              full_name: fullName.trim(),
              unit_id: Number(unitId),
            };
        const created = await apiRequest<{
          user: User;
          temporary_password: string;
        }>(usersEndpoint, { method: "POST", body: bodyPayload });
        setTempPwdInfo({
          username: created.user.username,
          password: created.temporary_password,
        });
        toast.success("Akun Baru Dibuat", `Akun @${created.user.username} siap digunakan.`);
      }
      setUserModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan akun pengguna.");
    } finally {
      setSavingUser(false);
    }
  };

  const handleResetPassword = async (u: User) => {
    setError(null);
    try {
      const url = isSysAdmin
        ? `/api/v1/admin/users/${u.id}/reset-password`
        : `/api/v1/manage/staff/${u.id}/reset-password`;
      const res = await apiRequest<{ user: User; temporary_password: string }>(url, {
        method: "POST",
      });
      setTempPwdInfo({
        username: res.user.username,
        password: res.temporary_password,
      });
      toast.success("Kata Sandi Direset", `Sandi sementara untuk @${res.user.username} diterbitkan.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mereset kata sandi.");
    }
  };

  const handleRevokeSessions = async (u: User) => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/v1/admin/users/${u.id}/revoke-sessions`,
        { method: "POST" },
      );
      toast.info("Sesi Dihentikan", res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghentikan sesi pengguna.");
    }
  };

  const handleTicketAction = async (
    t: PasswordResetTicket,
    action: "APPROVE" | "REJECT",
  ) => {
    setError(null);
    try {
      const res = await apiRequest<{
        ticket: PasswordResetTicket;
        temporary_password?: string;
      }>(`${resetsEndpoint}/${t.id}`, {
        method: "PATCH",
        body: {
          action,
          handled_note:
            action === "APPROVE"
              ? "Disetujui administrator."
              : "Ditolak oleh administrator.",
        },
      });
      if (res.temporary_password && res.ticket.username) {
        setTempPwdInfo({
          username: res.ticket.username,
          password: res.temporary_password,
        });
        toast.success("Tiket Lupa Sandi Disetujui", `Sandi sementara @${res.ticket.username} diterbitkan.`);
      } else {
        toast.info("Tiket Ditolak", "Permintaan reset kata sandi telah ditandai ditolak.");
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses tiket lupa sandi.");
    }
  };

  const pendingTickets = tickets.filter((t) => t.status === "PENDING").length;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">
            {isSysAdmin ? "Manajemen Pengguna Sistem" : "Manajemen Akun Dosen Wali"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isSysAdmin
              ? "Kelola seluruh akun lintas 3 peran baku, hentikan sesi aktif, dan proses tiket lupa kata sandi."
              : "Kelola akun dosen wali (role staff) dan proses pengajuan lupa kata sandi dosen wali."}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          style={{ backgroundColor: "var(--brand-primary)" }}
          className="px-4 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {isSysAdmin ? "Tambah Pengguna" : "Tambah Dosen Wali"}
        </button>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <div className="bg-white rounded-2xl border border-[#E8EDF2] overflow-hidden">
        <div className="px-5 pt-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-6 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTab("users")}
              className={`pb-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                tab === "users"
                  ? "border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Daftar Akun ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("resets")}
              className={`pb-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                tab === "resets"
                  ? "border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Tiket Lupa Sandi ({pendingTickets} Menunggu)
            </button>
          </div>

          {isSysAdmin && tab === "users" && (
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="mb-2 px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="">Semua Role</option>
              <option value="staff">Dosen Wali</option>
              <option value="manager_admin">Admin Pengelola</option>
              <option value="system_admin">Admin Sistem</option>
            </select>
          )}
        </div>

        <div className="p-5">
          {loading ? (
            <LoadingBlock />
          ) : tab === "users" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                    <th className="py-2.5 pr-3">Username</th>
                    <th className="py-2.5 px-3">Nama Lengkap</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Unit</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Masuk Terakhir</th>
                    <th className="py-2.5 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-semibold text-slate-800">{u.username}</td>
                      <td className="py-3 px-3 text-slate-700">{u.full_name}</td>
                      <td className="py-3 px-3">
                        <StatusBadge
                          label={formatRoleLabel(u.role)}
                          tone={
                            u.role === "system_admin"
                              ? "red"
                              : u.role === "manager_admin"
                                ? "blue"
                                : "green"
                          }
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-600">{u.unit_code || "-"}</td>
                      <td className="py-3 px-3">
                        <StatusBadge
                          label={
                            !u.is_active
                              ? "Nonaktif"
                              : u.must_change_password
                                ? "Wajib Ganti Sandi"
                                : "Aktif"
                          }
                          tone={
                            !u.is_active
                              ? "slate"
                              : u.must_change_password
                                ? "amber"
                                : "green"
                          }
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                        {formatWibTimestamp(u.last_login_at)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="p-1.5 rounded-lg border border-slate-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            title="Edit Akun"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleResetPassword(u)}
                            className="p-1.5 rounded-lg border border-slate-200 text-amber-600 hover:bg-amber-50 cursor-pointer"
                            title="Terbitkan Sandi Sementara"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          {isSysAdmin && (
                            <button
                              type="button"
                              onClick={() => void handleRevokeSessions(u)}
                              className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Hentikan Sesi Aktif"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : !tickets.length ? (
            <p className="text-center text-xs text-slate-400 py-8">
              Belum ada pengajuan lupa kata sandi.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                    <th className="py-2.5 pr-3">Pengguna</th>
                    <th className="py-2.5 px-3">Role / Unit</th>
                    <th className="py-2.5 px-3">Catatan Pemohon</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Diajukan</th>
                    <th className="py-2.5 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-semibold text-slate-800">
                        {t.full_name} <span className="text-slate-400">(@{t.username})</span>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {t.user_role ? formatRoleLabel(t.user_role) : "-"}{" "}
                        {t.unit_name ? `· ${t.unit_name}` : ""}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{t.note || "-"}</td>
                      <td className="py-3 px-3">
                        <StatusBadge
                          label={t.status}
                          tone={
                            t.status === "COMPLETED"
                              ? "green"
                              : t.status === "REJECTED"
                                ? "red"
                                : "amber"
                          }
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                        {formatWibTimestamp(t.created_at)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        {t.status === "PENDING" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleTicketAction(t, "APPROVE")}
                              className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                              title="Setujui & Buat Sandi Sementara"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleTicketAction(t, "REJECT")}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                              title="Tolak Tiket"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">Diproses</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal Tambah/Edit Pengguna */}
      <Modal
        open={userModalOpen}
        title={
          editingUser
            ? `Edit Pengguna (${editingUser.username})`
            : isSysAdmin
              ? "Tambah Pengguna Baru"
              : "Tambah Akun Dosen Wali"
        }
        onClose={() => setUserModalOpen(false)}
      >
        <form onSubmit={handleSaveUser} className="space-y-3.5">
          {!editingUser && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: dosen_citra"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>
          {isSysAdmin && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role Baku
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="staff">Dosen Wali (staff)</option>
                <option value="manager_admin">Admin Pengelola (manager_admin)</option>
                <option value="system_admin">Admin Sistem (system_admin)</option>
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Program Studi / Unit {!isSysAdmin ? "(Wajib)" : "(Opsional untuk Admin Sistem)"}
            </label>
            <select
              required={!isSysAdmin}
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              {isSysAdmin && <option value="">Lintas Unit / Tidak Terikat</option>}
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </select>
          </div>
          {editingUser && (
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Akun aktif (dapat masuk ke portal)
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingUser}
              style={{ backgroundColor: "var(--brand-primary)" }}
              className="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer"
            >
              {savingUser ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Tampilkan Kata Sandi Sementara 1x */}
      <Modal
        open={Boolean(tempPwdInfo)}
        title="Kata Sandi Sementara (Ditampilkan Satu Kali)"
        onClose={() => {
          setTempPwdInfo(null);
          setCopied(false);
        }}
      >
        {tempPwdInfo && (
          <div className="space-y-4 text-xs">
            <p className="text-slate-600 leading-relaxed">
              Serahkan kata sandi sementara berikut kepada pengguna{" "}
              <strong>@{tempPwdInfo.username}</strong> melalui saluran internal aman. Pengguna wajib menggantinya saat pertama kali masuk.
            </p>
            <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-between gap-2">
              <code className="text-sm font-bold text-slate-800 select-all">
                {tempPwdInfo.password}
              </code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(tempPwdInfo.password);
                  setCopied(true);
                  toast.success("Tersalin", "Kata sandi sementara disalin ke clipboard.");
                }}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? "Tersalin" : "Salin"}
              </button>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setTempPwdInfo(null);
                  setCopied(false);
                }}
                style={{ backgroundColor: "var(--brand-primary)" }}
                className="px-4 py-2 rounded-xl text-white font-semibold cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
