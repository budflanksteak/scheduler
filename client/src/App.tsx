import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { useAuthInit } from './hooks/useAuth';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { RoleGate } from './components/auth/RoleGate';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { SchedulePage } from './pages/SchedulePage';
import { EmployeesPage } from './pages/EmployeesPage';
import { JobsPage } from './pages/JobsPage';
import { MySchedulePage } from './pages/MySchedulePage';
import { AutoSchedulePage } from './pages/AutoSchedulePage';
import { Role } from '@worker-scheduler/shared';

function App() {
  const { isLoading } = useAuthInit();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="my-schedule" element={<MySchedulePage />} />
        <Route
          path="employees"
          element={
            <RoleGate roles={[Role.ADMIN]}>
              <EmployeesPage />
            </RoleGate>
          }
        />
        <Route
          path="jobs"
          element={
            <RoleGate roles={[Role.ADMIN]}>
              <JobsPage />
            </RoleGate>
          }
        />
        <Route
          path="auto-schedule"
          element={
            <RoleGate roles={[Role.ADMIN]}>
              <AutoSchedulePage />
            </RoleGate>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
