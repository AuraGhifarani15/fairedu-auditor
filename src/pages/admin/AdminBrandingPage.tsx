import React, { useEffect, useState } from "react";
import { ImagePlus, Palette, Trash2 } from "lucide-react";
import { apiRequest } from "../../lib/api";
import { useBranding } from "../../context/BrandingContext";
import { useToast } from "../../context/ToastContext";
import { BrandLogo, ErrorAlert } from "../../components/ui";

const MAX_LOGO_BYTES = 500 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/webp", "image/svg+xml"]);

export function AdminBrandingPage() {
  const { branding, refreshBranding } = useBranding();
  const toast = useToast();

  const [appName, setAppName] = useState(branding.app_name);
  const [institutionName, setInstitutionName] = useState(branding.institution_name);
  const [loginTagline, setLoginTagline] = useState(branding.login_tagline);
  const [primaryColor, setPrimaryColor] = useState(branding.primary_color);
  const [logoDataUri, setLogoDataUri] = useState<string | null>(branding.logo_data_uri);
  const [removeLogo, setRemoveLogo] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAppName(branding.app_name);
    setInstitutionName(branding.institution_name);
    setLoginTagline(branding.login_tagline);
    setPrimaryColor(branding.primary_color);
    setLogoDataUri(branding.logo_data_uri);
  }, [branding]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_MIME.has(file.type)) {
      setError("Format logo wajib PNG, WebP, atau SVG.");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setError("Ukuran berkas logo maksimal 500 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUri(reader.result);
        setRemoveLogo(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiRequest("/api/v1/admin/settings/branding", {
        method: "PUT",
        body: {
          app_name: appName.trim(),
          institution_name: institutionName.trim(),
          login_tagline: loginTagline.trim(),
          primary_color: primaryColor.trim(),
          logo_data_uri: removeLogo ? null : logoDataUri,
          remove_logo: removeLogo,
        },
      });
      await refreshBranding();
      toast.success("Identitas Portal Disimpan", "Tampilan & logo portal telah diperbarui.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan pengaturan identitas.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="bg-white rounded-2xl border border-[#E8EDF2] p-5">
        <h1 className="text-lg font-bold text-slate-800">
          Identitas & Tampilan Portal
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Atur nama aplikasi, instansi, warna aksen primer, serta unggah logo portal yang tersimpan persisten di basis data.
        </p>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Aplikasi Portal
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Instansi / Universitas
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tagline Halaman Masuk
            </label>
            <textarea
              rows={2}
              required
              minLength={4}
              value={loginTagline}
              onChange={(e) => setLoginTagline(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Warna Aksen Primer (#RRGGBB)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value.toUpperCase())}
                className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer"
              />
              <input
                type="text"
                pattern="^#[0-9A-Fa-f]{6}$"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value.toUpperCase())}
                className="w-36 px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Logo Portal (PNG, WebP, atau SVG · Maks. 500 KB)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                Pilih Berkas Logo
                <input
                  type="file"
                  accept="image/png,image/webp,image/svg+xml"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {logoDataUri && !removeLogo && (
                <button
                  type="button"
                  onClick={() => {
                    setLogoDataUri(null);
                    setRemoveLogo(true);
                  }}
                  className="px-3 py-2 rounded-xl border border-rose-200 text-xs font-medium text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Logo Kustom
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            style={{ backgroundColor: primaryColor }}
            className="px-5 py-2.5 rounded-xl text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            {saving ? "Menyimpan..." : "Simpan Identitas Portal"}
          </button>
        </form>

        {/* Pratinjau Langsung */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E8EDF2] p-5 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Pratinjau Header Portal
          </h2>
          <div className="p-4 rounded-2xl border border-slate-200 bg-[#F5F7FA]">
            <div className="bg-white rounded-xl border border-[#E8EDF2] px-4 py-3 flex items-center gap-3">
              {logoDataUri && !removeLogo ? (
                <img
                  src={logoDataUri}
                  alt={appName}
                  className="w-10 h-10 rounded-xl object-contain"
                />
              ) : (
                <BrandLogo size={40} />
              )}
              <div>
                <p className="text-sm font-bold text-slate-800 uppercase">{appName}</p>
                <p className="text-[11px] font-medium" style={{ color: primaryColor }}>
                  {institutionName}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
              “{loginTagline}”
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
