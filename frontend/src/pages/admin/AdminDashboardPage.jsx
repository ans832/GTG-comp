import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-[#1a1a1a]">Business Overview</h1>
          <p className="text-sm text-[#555555]">
            Today: {formatDateIST(today)} | Month: {formatMonthLabel(currentMonth)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/attendance"
            className="px-3 py-1.5 text-sm bg-[#1f3a5f] text-white rounded-sm hover:bg-[#162b47]"
          >
            Mark Attendance
          </Link>
          <Link
            to="/admin/parties"
            className="px-3 py-1.5 text-sm bg-white border border-[#c8c8c2] rounded-sm hover:bg-[#f2f2ef]"
          >
            Party Accounts
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#d4d4d0] rounded-sm p-4">
          <p className="text-xs text-[#555555]">Active Workers</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{kpis.totalActiveWorkers}</p>
          <p className="text-xs text-[#555555] mt-1">
            Present: {kpis.todayPresentCount} | Absent: {kpis.todayAbsentCount} | Leave:{' '}
            {kpis.todayOnLeaveCount}
          </p>
        </div>

        <div className="bg-white border border-[#d4d4d0] rounded-sm p-4">
          <p className="text-xs text-[#555555]">Monthly Payroll Estimate</p>
          <p className="text-2xl font-bold tabular-nums mt-1">
            {formatINR(kpis.monthlyPayrollEstimatePaise)}
          </p>
          <p className="text-xs text-[#555555] mt-1">{formatMonthLabel(currentMonth)}</p>
        </div>

        <div className="bg-white border border-[#d4d4d0] rounded-sm p-4">
          <p className="text-xs text-[#555555]">Pending Salaries</p>
          <p className="text-2xl font-bold text-[#8b1e1e] tabular-nums mt-1">
            {formatINR(kpis.pendingSalariesPaise)}
          </p>
          <p className="text-xs text-[#555555] mt-1">
            Advances Outstanding: {formatINR(kpis.totalAdvancesOutstandingPaise)}
          </p>
        </div>

        <div className="bg-white border border-[#d4d4d0] rounded-sm p-4">
          <p className="text-xs text-[#555555]">Party Receivables</p>
          <p className="text-2xl font-bold text-[#1f3a5f] tabular-nums mt-1">
            {formatINR(kpis.partyReceivablesPaise)}
          </p>
          <p className="text-xs text-[#555555] mt-1">
            Today&apos;s Goods Supplied: {formatINR(kpis.todayGoodsSuppliedPaise)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Top Party Receivables (INR)">
          {topReceivables.length === 0 ? (
            <p className="text-sm text-[#555555] py-6 text-center">No outstanding party receivables.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topReceivables} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e6e6e2" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
                  <Bar dataKey="outstandingRupees" name="Outstanding (INR)" fill="#1f3a5f" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Recent Transactions">
          {recentTransactions.length === 0 ? (
            <p className="text-sm text-[#555555] py-6 text-center">No recent transactions recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-[#f2f2ef] border-b border-[#d4d4d0]">
                    <th className="px-2.5 py-1.5 text-left">Date</th>
                    <th className="px-2.5 py-1.5 text-left">Type</th>
                    <th className="px-2.5 py-1.5 text-left">Description</th>
                    <th className="px-2.5 py-1.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {recentTransactions.map((tx) => {
                    const b = TX_BADGE[tx.type] || { label: tx.type, tone: 'neutral' };
                    return (
                      <tr key={tx.id} className="border-b border-[#e6e6e2] last:border-b-0">
                        <td className="px-2.5 py-1.5 whitespace-nowrap">{formatDateIST(tx.date)}</td>
                        <td className="px-2.5 py-1.5">
                          <Badge tone={b.tone}>{b.label}</Badge>
                        </td>
                        <td className="px-2.5 py-1.5">{tx.label}</td>
                        <td className="px-2.5 py-1.5 text-right font-medium">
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
