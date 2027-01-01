import { lazy, Suspense } from 'react';
import { SetupPage } from './pages/auth/SetupPage.jsx';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { getHomePathForUser } from './utils/dateTime.js';
import { LoginPage } from './pages/auth/LoginPage.jsx';
import { ChangePasswordPage } from './pages/auth/ChangePasswordPage.jsx';
import { EmployeeDashboardPage } from './pages/employee/EmployeeDashboardPage.jsx';
import { MyHistoryPage } from './pages/employee/MyHistoryPage.jsx';
import { EmployeeListPage } from './pages/admin/EmployeeListPage.jsx';
import { EmployeeFormPage } from './pages/admin/EmployeeFormPage.jsx';
import { EmployeeProfilePage } from './pages/admin/EmployeeProfilePage.jsx';
const AttendanceReportPage = lazy(() => import('./pages/admin/AttendanceReportPage.jsx').then(module => ({ default: module.AttendanceReportPage })));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx').then(module => ({ default: module.AdminDashboardPage })));

function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-600">Loading...</p>
      </div>
    );
  }

  return <Navigate to={getHomePathForUser(user)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<p role="status" className="p-6">Loading page…</p>}>
          <Routes>
            <Route path="/set-password" element={<SetupPage />} />
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Accessible even when mustChangePassword is true */}
            <Route element={<ProtectedRoute allowMustChangePassword />}>
              <Route path="/change-password" element={<ChangePasswordPage />} />
            </Route>

            {/* Employee routes */}
            <Route element={<ProtectedRoute allowedRoles={['employee']} allowMustChangePassword />}>
              <Route path="/employee/dashboard" element={<EmployeeDashboardPage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['employee']} />}>
              <Route path="/employee/history" element={<MyHistoryPage />} />
            </Route>

            {/* Admin routes */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/employees" element={<EmployeeListPage />} />
              <Route path="/admin/employees/new" element={<EmployeeFormPage />} />
              <Route path="/admin/employees/:id" element={<EmployeeProfilePage />} />
              <Route path="/admin/employees/:id/edit" element={<EmployeeFormPage />} />
              <Route path="/admin/reports" element={<AttendanceReportPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
