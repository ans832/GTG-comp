import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import Button from '../ui/Button';
import BrandLogo from '../ui/BrandLogo';

const WORKER_NAV = [
  { to: '/worker', label: 'Overview', end: true },
  { to: '/worker/attendance', label: 'Attendance' },
  { to: '/worker/payroll', label: 'Salary' },
  { to: '/worker/payments', label: 'Advances & Paid' },
];

export default function WorkerLayout() {
  const { user, logout, isLoggingOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <header className="no-print bg-white border-b border-[#E2E8F0] sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#64748B] border-l border-[#E2E8F0] pl-3">
              <span className="font-medium text-[#0F172A]">{user?.name}</span>
              {user?.employeeCode && <span className="tabular-nums">({user.employeeCode})</span>}
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </Button>
        </div>

        <nav className="border-t border-[#F1F5F9] bg-white">
          <div className="max-w-3xl mx-auto px-2 grid grid-cols-4">
            {WORKER_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `py-2.5 text-center text-xs sm:text-sm border-b-2 transition-colors ${
                    isActive
                      ? 'border-[#1E3A8A] text-[#0F172A] font-semibold'
                      : 'border-transparent text-[#64748B] font-medium hover:text-[#0F172A]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-5">
        <Outlet />
      </main>
    </div>
  );
}
