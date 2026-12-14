import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  apiRequest,
  getStoredToken,
  registerAuthHandlers,
  setStoredToken,
} from "../lib/api";
import { useToast } from "./ToastContext";
import type { LoginResponse, User } from "../types/api";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  initializing: boolean;
  login: (username: string, password: string) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  applySession: (token: string, user: User) => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  initializing: true,
  login: async () => {
    throw new Error("AuthProvider belum terpasang");
  },
  logout: async () => {},
  refreshProfile: async () => {},
  applySession: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [initializing, setInitializing] = useState(true);

  const clearLocalSession = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthHandlers({
      onUnauthorized: () => {
        clearLocalSession();
        navigate("/login", { replace: true });
      },
      onForcePasswordChange: () => {
        navigate("/force-change-password", { replace: true });
      },
    });
  }, [clearLocalSession, navigate]);

  const refreshProfile = useCallback(async () => {
    const existing = getStoredToken();
    if (!existing) {
      setUser(null);
      setToken(null);
      setInitializing(false);
      return;
    }
    try {
      const me = await apiRequest<User>("/api/v1/profile/me");
      setUser(me);
      setToken(existing);
    } catch {
      clearLocalSession();
    } finally {
      setInitializing(false);
    }
  }, [clearLocalSession]);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const applySession = useCallback((newToken: string, newUser: User) => {
    setStoredToken(newToken);
    setToken(newToken);
    setUser(newUser);
  }, []);

  const login = useCallback(
    async (username: string, password: string): Promise<LoginResponse> => {
      const res = await apiRequest<LoginResponse>("/api/v1/auth/login", {
        method: "POST",
        auth: false,
        body: { username, password },
      });
      applySession(res.access_token, res.user);
      return res;
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await apiRequest("/api/v1/auth/logout", { method: "POST" });
      }
    } catch {
      // Abaikan kegagalan jaringan saat keluar; sesi lokal tetap dibersihkan.
    } finally {
      clearLocalSession();
      toast.info("Berhasil Keluar", "Sesi Anda telah dihentikan dengan aman.");
      navigate("/login", { replace: true });
    }
  }, [clearLocalSession, navigate, toast]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        login,
        logout,
        refreshProfile,
        applySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
