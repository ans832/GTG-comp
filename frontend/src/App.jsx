import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AdminLayout from './components/layout/AdminLayout';
import WorkerLayout from './components/layout/WorkerLayout';
import LoginPage from './pages/auth/LoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import WorkersPage from './pages/admin/WorkersPage';
import WorkerDetailPage from './pages/admin/WorkerDetailPage';
import AttendancePage from './pages/admin/AttendancePage';
import HolidaysPage from './pages/admin/HolidaysPage';
import PayrollPage from './pages/admin/PayrollPage';
import AdvancesPage from './pages/admin/AdvancesPage';
import SalaryPaymentsPage from './pages/admin/SalaryPaymentsPage';
import PartiesPage from './pages/admin/PartiesPage';
import PartyDetailPage from './pages/admin/PartyDetailPage';
import ReportsPage from './pages/admin/ReportsPage';
import WorkerDashboardPage from './pages/worker/WorkerDashboardPage';
import WorkerAttendancePage from './pages/worker/WorkerAttendancePage';
import WorkerPayrollPage from './pages/worker/WorkerPayrollPage';
import WorkerPaymentsPage from './pages/worker/WorkerPaymentsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="workers" element={<WorkersPage />} />
          <Route path="workers/:id" element={<WorkerDetailPage />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="holidays" element={<HolidaysPage />} />
          <Route path="payroll" element={<PayrollPage />} />
          <Route path="advances" element={<AdvancesPage />} />
          <Route path="salary-payments" element={<SalaryPaymentsPage />} />
          <Route path="parties" element={<PartiesPage />} />
          <Route path="parties/:id" element={<PartyDetailPage />} />
          <Route path="reports" element={<ReportsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['worker']} />}>
        <Route path="/worker" element={<WorkerLayout />}>
          <Route index element={<WorkerDashboardPage />} />
          <Route path="attendance" element={<WorkerAttendancePage />} />
          <Route path="payroll" element={<WorkerPayrollPage />} />
          <Route path="payments" element={<WorkerPaymentsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
