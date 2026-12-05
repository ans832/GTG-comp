import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import Button from '../ui/Button';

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
    <div className="min-h-screen bg-[#f8f8f6] text-[#1a1a1a] flex flex-col">
      <header className="no-print bg-white border-b border-[#d4d4d0] sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div>
            <p className="text-base font-bold text-[#1f3a5f] leading-tight">Worker Portal</p>
            <p className="text-xs text-[#555555]">
              {user?.name} {user?.employeeCode ? `(${user.employeeCode})` : ''}
            </p>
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

        <nav className="border-t border-[#e6e6e2] bg-[#fafaf8]">
          <div className="max-w-3xl mx-auto px-2 grid grid-cols-4">
            {WORKER_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `py-2 text-center text-xs sm:text-sm border-b-2 transition-colors ${
                    isActive
                      ? 'border-[#1f3a5f] text-[#1f3a5f] font-semibold bg-white'
                      : 'border-transparent text-[#555555] hover:text-[#1a1a1a]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-4">
        <Outlet />
      </main>
    </div>
  );
}
