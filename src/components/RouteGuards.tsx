import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { UserRole } from "../types/api";
import { LoadingBlock } from "./ui";

export function RequireAuth({ allowForceChange = false }: { allowForceChange?: boolean }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA]">
        <LoadingBlock label="Memuat sesi pengguna..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.must_change_password && !allowForceChange) {
    return <Navigate to="/force-change-password" replace />;
  }

  if (!user.must_change_password && allowForceChange) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export function RequireRoles({ roles }: { roles: UserRole[] }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!roles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }
  return <Outlet />;
}

export function RedirectIfAuthenticated({ children }: { children: React.ReactNode }) {
  const { user, initializing } = useAuth();
  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA]">
        <LoadingBlock label="Memeriksa sesi..." />
      </div>
    );
  }
  if (user) {
    if (user.must_change_password) {
      return <Navigate to="/force-change-password" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}
