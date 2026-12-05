import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import Button from '../ui/Button';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/workers', label: 'Workers' },
  { to: '/admin/attendance', label: 'Attendance' },
  { to: '/admin/holidays', label: 'Holidays' },
  { to: '/admin/payroll', label: 'Payroll' },
  { to: '/admin/advances', label: 'Advances' },
  { to: '/admin/salary-payments', label: 'Salary Payments' },
  { to: '/admin/parties', label: 'Parties & Goods' },
  { to: '/admin/reports', label: 'Reports' },
];

export default function AdminLayout() {
  const { user, logout, isLoggingOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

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
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-1.5 border border-[#d4d4d0] rounded-sm"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <span className="text-lg font-bold tracking-tight text-[#1f3a5f]">
              Business Management System
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-[#555555]">
              {user?.name} <span className="text-xs uppercase border border-[#d4d4d0] px-1.5 py-0.5 rounded-sm bg-[#f2f2ef]">Admin</span>
            </span>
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
        </div>

        <nav className="hidden lg:block border-t border-[#e6e6e2] bg-[#fafaf8]">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3 py-2 text-sm whitespace-nowrap border-b-2 transition-colors ${
                    isActive
                      ? 'border-[#1f3a5f] text-[#1f3a5f] font-semibold bg-white'
                      : 'border-transparent text-[#444440] hover:text-[#1a1a1a] hover:bg-[#f2f2ef]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>

        {mobileOpen && (
          <nav className="lg:hidden border-t border-[#e6e6e2] bg-white px-4 py-2 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2 text-sm rounded-sm ${
                    isActive
                      ? 'bg-[#eaf0f6] text-[#1f3a5f] font-semibold'
                      : 'text-[#1a1a1a] hover:bg-[#f2f2ef]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5">
        <Outlet />
      </main>
    </div>
  );
}
