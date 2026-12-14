import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { BrandingProvider } from "./context/BrandingContext";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import {
  RedirectIfAuthenticated,
  RequireAuth,
  RequireRoles,
} from "./components/RouteGuards";
import { AppLayout } from "./layouts/AppLayout";

import { LoginPage } from "./pages/auth/LoginPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { ForceChangePasswordPage } from "./pages/auth/ForceChangePasswordPage";
import { ForbiddenPage, NotFoundPage } from "./pages/ErrorPages";

import { DashboardPage } from "./pages/DashboardPage";
import { NewCasePage } from "./pages/NewCasePage";
import { CasesListPage } from "./pages/CasesListPage";
import { CaseDetailPage } from "./pages/CaseDetailPage";
import { SimulatorPage } from "./pages/SimulatorPage";
import { CorrectionRequestsPage } from "./pages/CorrectionRequestsPage";
import { BatchUploadPage } from "./pages/BatchUploadPage";
import { ModelEvaluationPage } from "./pages/ModelEvaluationPage";
import { MitigationImpactPage } from "./pages/MitigationImpactPage";
import { ReportsPage } from "./pages/ReportsPage";
import { MasterUnitsPage } from "./pages/MasterUnitsPage";
import { MasterPeriodsPage } from "./pages/MasterPeriodsPage";
import { UsersManagementPage } from "./pages/UsersManagementPage";
import { ProfilePage } from "./pages/ProfilePage";

import { AdminBrandingPage } from "./pages/admin/AdminBrandingPage";
import { AdminRolesPage } from "./pages/admin/AdminRolesPage";
import { AdminActivityLogsPage } from "./pages/admin/AdminActivityLogsPage";
import { AdminSystemHealthPage } from "./pages/admin/AdminSystemHealthPage";

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <BrandingProvider>
          <AuthProvider>
          <Routes>
            {/* Rute Publik */}
            <Route
              path="/login"
              element={
                <RedirectIfAuthenticated>
                  <LoginPage />
                </RedirectIfAuthenticated>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <RedirectIfAuthenticated>
                  <ForgotPasswordPage />
                </RedirectIfAuthenticated>
              }
            />
            <Route path="/403" element={<ForbiddenPage />} />
            <Route path="/404" element={<NotFoundPage />} />

            {/* Rute Wajib Ganti Sandi Sementara */}
            <Route element={<RequireAuth allowForceChange />}>
              <Route path="/force-change-password" element={<ForceChangePasswordPage />} />
            </Route>

            {/* Rute Terautentikasi dengan Sidebar Layout */}
            <Route element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/cases/new" element={<NewCasePage />} />
                <Route path="/cases" element={<CasesListPage />} />
                <Route path="/simulator" element={<SimulatorPage />} />
                <Route path="/correction-requests" element={<CorrectionRequestsPage />} />
                <Route path="/profile" element={<ProfilePage />} />

                {/* Rute Khusus manager_admin & system_admin */}
                <Route element={<RequireRoles roles={["manager_admin", "system_admin"]} />}>
                  <Route path="/cases/batch-upload" element={<BatchUploadPage />} />
                  <Route path="/audit/model-evaluation" element={<ModelEvaluationPage />} />
                  <Route path="/audit/mitigation-impact" element={<MitigationImpactPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                  <Route path="/master/units" element={<MasterUnitsPage />} />
                  <Route path="/master/periods" element={<MasterPeriodsPage />} />
                  <Route
                    path="/users/staff"
                    element={<UsersManagementPage mode="manager" />}
                  />
                </Route>

                {/* Route dinamis detail kasus ditempatkan setelah static /cases/new & /cases/batch-upload */}
                <Route path="/cases/:caseCode" element={<CaseDetailPage />} />

                {/* Rute Khusus system_admin */}
                <Route element={<RequireRoles roles={["system_admin"]} />}>
                  <Route
                    path="/admin/users"
                    element={<UsersManagementPage mode="admin" />}
                  />
                  <Route path="/admin/branding" element={<AdminBrandingPage />} />
                  <Route path="/admin/roles" element={<AdminRolesPage />} />
                  <Route path="/admin/activity-logs" element={<AdminActivityLogsPage />} />
                  <Route path="/admin/system-health" element={<AdminSystemHealthPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </AuthProvider>
        </BrandingProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
