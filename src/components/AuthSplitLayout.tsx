import React from "react";
import loginHeroImg from "../assets/login-hero.jpg";
import { useBranding } from "../context/BrandingContext";
import { computeDarkerHex, hexToRgba } from "../lib/format";

export function AuthSplitLayout({
  children,
  footerText,
  heroHeading = "Halo!",
  heroQuote = "“Kenali kendala akademik lebih cepat, dampingi mahasiswa lebih tepat.”",
  heroDescription,
}: {
  children: React.ReactNode;
  footerText: string;
  heroHeading?: string;
  heroQuote?: string;
  heroDescription?: string;
}) {
  const { branding } = useBranding();
  const primary = branding.primary_color || "#15803D";
  const darker = computeDarkerHex(primary, 0.22);

  return (
    <div className="min-h-screen w-full bg-white grid grid-cols-1 lg:grid-cols-2">
      {/* Kolom Kiri: Form Putih Penuh */}
      <div className="min-h-screen px-8 sm:px-14 lg:px-20 py-8 flex flex-col justify-between bg-white">
        <div className="max-w-md w-full mx-auto my-auto">{children}</div>
        <p className="text-[11px] text-slate-400 text-center pt-6">{footerText}</p>
      </div>

      {/* Kolom Kanan: Panel Hero Hijau Penuh dengan Foto Latar */}
      <div className="hidden lg:block lg:p-3.5 min-h-screen bg-white">
        <div className="relative w-full h-full min-h-[calc(100vh-28px)] rounded-[24px] overflow-hidden shadow-sm">
          <img
            src={loginHeroImg}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center scale-105"
          />

          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(165deg, ${hexToRgba(primary, 0.88)} 0%, ${hexToRgba(darker, 0.80)} 52%, rgba(124, 139, 40, 0.78) 100%)`,
            }}
          />

          <div className="relative z-10 h-full flex flex-col justify-center px-14 xl:px-20 text-white">
            <div className="max-w-lg">
              <p className="text-sm font-medium tracking-wide text-white/90">
                {branding.app_name} · {branding.institution_name}
              </p>
              <h2 className="text-5xl xl:text-6xl font-bold text-[#FACC15] mt-3 leading-tight">
                {heroHeading}
              </h2>
              <p className="text-lg xl:text-xl italic font-medium text-white/95 mt-3">
                {heroQuote}
              </p>
              <p className="text-sm xl:text-base text-white/90 mt-6 leading-relaxed">
                {heroDescription || branding.login_tagline}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
