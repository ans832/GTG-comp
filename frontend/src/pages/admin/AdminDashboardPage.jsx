import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Building2, CalendarCheck2, Users } from 'lucide-react';
import { dashboardApi } from '../../api/dashboard.api';
import { getErrorMessage } from '../../api/client';
import { formatINR } from '../../utils/format';
import { formatDateIST, formatMonthLabel } from '../../utils/date';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

const TX_BADGE = {
  SALARY_PAYMENT: { label: 'Salary Paid', tone: 'info' },
  ADVANCE: { label: 'Advance', tone: 'warning' },
  GOODS_SUPPLY: { label: 'Goods Supplied', tone: 'neutral' },
  PARTY_PAYMENT: { label: 'Party Receipt', tone: 'success' },
};

export default function AdminDashboardPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard', 'admin'],
    queryFn: dashboardApi.getAdmin,
  });

  if (isLoading) return <Spinner label="Loading dashboard..." />;
  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  const { kpis, topReceivables, recentTransactions, today, currentMonth } = data;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-xl px-6 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">Business Overview</h1>
          <p className="text-sm sm:text-[15px] text-[#64748B] mt-1 tabular-nums">
            Today: {formatDateIST(today)} · Month: {formatMonthLabel(currentMonth)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/admin/parties"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-white text-[#334155] border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] hover:border-[#94A3B8] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all"
          >
            <Building2 className="w-4 h-4 text-[#64748B]" />
            <span>Party Accounts</span>
          </Link>
          <Link
            to="/admin/attendance"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-[15px] font-semibold bg-[#0F172A] text-white border border-[#0F172A] rounded-md hover:bg-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-all"
          >
            <CalendarCheck2 className="w-4 h-4" />
            <span>Mark Attendance</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Active Workers
            </p>
            <Users className="w-4 h-4 text-[#94A3B8]" />
          </div>
          <p className="text-3xl font-bold text-[#0F172A] tabular-nums mt-2">
            {kpis.totalActiveWorkers}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B] mt-3 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
              Present: <strong className="text-[#0F172A]">{kpis.todayPresentCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
              Absent: <strong className="text-[#0F172A]">{kpis.todayAbsentCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
              Leave: <strong className="text-[#0F172A]">{kpis.todayOnLeaveCount}</strong>
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
            Monthly Payroll Estimate
          </p>
          <p className="text-3xl font-bold text-[#0F172A] tabular-nums mt-2">
            {formatINR(kpis.monthlyPayrollEstimatePaise)}
          </p>
          <p className="text-xs text-[#64748B] mt-3">{formatMonthLabel(currentMonth)}</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
            Pending Salaries
          </p>
          <p
            className={`text-3xl font-bold tabular-nums mt-2 ${
              kpis.pendingSalariesPaise > 0 ? 'text-[#B91C1C]' : 'text-[#0F172A]'
            }`}
          >
            {formatINR(kpis.pendingSalariesPaise)}
          </p>
          <p className="text-xs text-[#64748B] mt-3 tabular-nums">
            Advances Outstanding:{' '}
            <span className="font-medium text-[#B45309]">
              {formatINR(kpis.totalAdvancesOutstandingPaise)}
            </span>
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
            Party Receivables
          </p>
          <p className="text-3xl font-bold text-[#1E3A8A] tabular-nums mt-2">
            {formatINR(kpis.partyReceivablesPaise)}
          </p>
          <p className="text-xs text-[#64748B] mt-3 tabular-nums">
            Today&apos;s Goods Supplied:{' '}
            <span className="font-medium text-[#0F172A]">
              {formatINR(kpis.todayGoodsSuppliedPaise)}
            </span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="Top Party Receivables (INR)">
          {topReceivables.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-10 h-10 rounded-full bg-[#F1F5F9] flex items-center justify-center mb-3">
                <Building2 className="w-5 h-5 text-[#64748B]" />
              </div>
              <p className="text-sm font-medium text-[#0F172A]">No outstanding party receivables</p>
              <p className="text-xs text-[#64748B] mt-1">
                All party accounts are currently settled.
              </p>
              <Link
                to="/admin/parties"
                className="mt-3 text-xs font-medium text-[#1E3A8A] hover:underline"
              >
                View Party Accounts →
              </Link>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topReceivables} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={{ stroke: '#E2E8F0' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="outstandingRupees" name="Outstanding (INR)" fill="#1E3A8A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Recent Transactions" noPadding>
          {recentTransactions.length === 0 ? (
            <p className="text-sm text-[#64748B] py-12 text-center">
              No recent transactions recorded.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Date
                    </th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Type
                    </th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Description
                    </th>
                    <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                  {recentTransactions.map((tx) => {
                    const b = TX_BADGE[tx.type] || { label: tx.type, tone: 'neutral' };
                    return (
                      <tr key={tx.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap text-[#475569]">
                          {formatDateIST(tx.date)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={b.tone}>{b.label}</Badge>
                        </td>
                        <td className="px-4 py-3 text-[#0F172A] font-medium">{tx.label}</td>
                        <td className="px-4 py-3 text-right font-semibold text-[#0F172A]">
                          {formatINR(tx.amountPaise)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
