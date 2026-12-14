import { Link } from "react-router-dom";
import { ShieldAlert, FileQuestion } from "lucide-react";

export function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#E8EDF2] p-8 text-center shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-800 mt-4">403 · Akses Dibatasi</h1>
        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
          Peran akun Anda tidak memiliki izin untuk membuka halaman atau sumber daya ini.
        </p>
        <Link
          to="/dashboard"
          style={{ backgroundColor: "var(--brand-primary)" }}
          className="inline-flex mt-6 px-5 py-2.5 rounded-xl text-white text-xs font-semibold hover:opacity-95"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#E8EDF2] p-8 text-center shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center">
          <FileQuestion className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-800 mt-4">404 · Halaman Tidak Ditemukan</h1>
        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
          Rute yang Anda tuju tidak tersedia atau telah dipindahkan.
        </p>
        <Link
          to="/dashboard"
          style={{ backgroundColor: "var(--brand-primary)" }}
          className="inline-flex mt-6 px-5 py-2.5 rounded-xl text-white text-xs font-semibold hover:opacity-95"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}
