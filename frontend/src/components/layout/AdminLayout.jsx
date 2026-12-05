import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Users,
  CalendarCheck2,
  CalendarDays,
  Receipt,
  Wallet,
  CreditCard,
  Building2,
  FileBarChart2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import Button from '../ui/Button';
import BrandLogo from '../ui/BrandLogo';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/workers', label: 'Workers', icon: Users },
  { to: '/admin/attendance', label: 'Attendance', icon: CalendarCheck2 },
  { to: '/admin/holidays', label: 'Holidays', icon: CalendarDays },
  { to: '/admin/payroll', label: 'Payroll', icon: Receipt },
  { to: '/admin/advances', label: 'Advances', icon: Wallet },
  { to: '/admin/salary-payments', label: 'Salary Payments', icon: CreditCard },
  { to: '/admin/parties', label: 'Parties & Goods', icon: Building2 },
  { to: '/admin/reports', label: 'Reports', icon: FileBarChart2 },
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
    <div className="min-h-screen w-full bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-[#E2E8F0] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-[#F1F5F9]">
          <NavLink to="/admin" className="focus:outline-none">
            <BrandLogo />
          </NavLink>
        </div>

        <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 text-sm rounded-md transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                      : 'text-[#475569] font-medium hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#F1F5F9] bg-[#F8FAFC]/60">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F172A] truncate">{user?.name}</p>
              <span className="inline-block mt-0.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                ADMIN
              </span>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </Button>
        </div>
      </aside>

      {/* Main Content Area (Full Width) */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header (Mobile menu + Admin bar) */}
        <header className="no-print bg-white border-b border-[#E2E8F0] sticky top-0 z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-4 lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="p-1.5 border border-[#E2E8F0] rounded-md text-[#475569] hover:bg-[#F8FAFC]"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <NavLink to="/admin" className="focus:outline-none">
              <BrandLogo />
            </NavLink>
          </div>

          <Button variant="secondary" size="sm" onClick={handleLogout} disabled={isLoggingOut}>
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </Button>
        </header>

        {mobileOpen && (
          <nav className="no-print lg:hidden border-b border-[#E2E8F0] bg-white px-4 py-3 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        )}

        <main className="flex-1 w-full max-w-[1400px] mx-auto px-6 sm:px-10 lg:px-12 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
