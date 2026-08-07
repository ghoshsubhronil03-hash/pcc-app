import { Route, Routes } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "./layout/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { StudentsListPage } from "./pages/StudentsListPage";
import { StudentFormPage } from "./pages/StudentFormPage";
import { StudentDetailPage } from "./pages/StudentDetailPage";
import { FeesByQuarterPage } from "./pages/FeesByQuarterPage";
import { AttendancePage } from "./pages/AttendancePage";
import { AttendanceHistoryPage } from "./pages/AttendanceHistoryPage";
import { SettingsPage } from "./pages/SettingsPage";
import { LoginPage } from "./pages/LoginPage";
import { getAuthStatus } from "./api/auth";

function App() {
  // A single gate for the whole app — matches the "one shared admin password" model:
  // there's no per-page protection, just "logged in" or "show the Login screen instead."
  const { data: authStatus, isLoading } = useQuery({
    queryKey: ["auth", "status"],
    queryFn: getAuthStatus,
    retry: false,
  });

  if (isLoading) {
    return <div className="flex min-h-dvh items-center justify-center text-sm text-slate-400">Loading…</div>;
  }

  if (!authStatus?.isAuthenticated) {
    return <LoginPage isSetUp={authStatus?.isSetUp ?? false} />;
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/students" element={<StudentsListPage />} />
        <Route path="/students/new" element={<StudentFormPage />} />
        <Route path="/students/:id" element={<StudentDetailPage />} />
        <Route path="/students/:id/edit" element={<StudentFormPage />} />
        <Route path="/fees" element={<FeesByQuarterPage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/attendance/history" element={<AttendanceHistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}

export default App;
