import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest } from "../lib/api";
import { computeDarkerHex, computeSoftHexTint } from "../lib/format";
import type { Branding } from "../types/api";

const DEFAULT_BRANDING: Branding = {
  app_name: "FairEdu Auditor",
  institution_name: "Portal Pendampingan Akademik",
  login_tagline:
    "Platform pemantauan mahasiswa Semester 1 untuk membantu dosen wali mengenali kendala akademik dan mengatur jadwal pendampingan.",
  primary_color: "#15803D",
  logo_data_uri: null,
  updated_at: "",
};

interface BrandingContextValue {
  branding: Branding;
  loading: boolean;
  refreshBranding: () => Promise<void>;
}

const BrandingContext = createContext<BrandingContextValue>({
  branding: DEFAULT_BRANDING,
  loading: true,
  refreshBranding: async () => {},
});

function applyThemeTokens(branding: Branding): void {
  const root = document.documentElement;
  const primary = branding.primary_color || "#15803D";
  root.style.setProperty("--brand-primary", primary);
  root.style.setProperty("--brand-primary-hover", computeDarkerHex(primary, 0.14));
  root.style.setProperty("--brand-primary-soft", computeSoftHexTint(primary));
  root.style.setProperty("--brand-primary-border", computeSoftHexTint(primary));
  document.title = `${branding.app_name} — ${branding.institution_name}`;

  if (branding.logo_data_uri) {
    let icon = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = branding.logo_data_uri;
  }
}

export function BrandingProvider({ children }: { children: React.ReactNode }) {
  const [branding, setBranding] = useState<Branding>(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(true);

  const refreshBranding = useCallback(async () => {
    try {
      const data = await apiRequest<Branding>("/api/v1/settings/branding", {
        auth: false,
      });
      setBranding(data);
      applyThemeTokens(data);
    } catch {
      applyThemeTokens(DEFAULT_BRANDING);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBranding();
  }, [refreshBranding]);

  return (
    <BrandingContext.Provider value={{ branding, loading, refreshBranding }}>
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding(): BrandingContextValue {
  return useContext(BrandingContext);
}
