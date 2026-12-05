import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../../api/dashboard.api';
import { getErrorMessage } from '../../api/client';
import { formatINR } from '../../utils/format';
import { formatMonthLabel, getCurrentMonthIST } from '../../utils/date';
import Input from '../../components/ui/Input';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import { STATUS_BADGE } from '../admin/AttendancePage';

export default function WorkerDashboardPage() {
  const [month, setMonth] = useState(getCurrentMonthIST());

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard', 'worker', month],
    queryFn: () => dashboardApi.getWorker(month),
  });

  if (isLoading) return <Spinner label="Loading your dashboard..." />;
  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  const { summary, salary, calendar } = data;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-[#1a1a1a]">{formatMonthLabel(month)}</h1>
          <p className="text-xs text-[#555555]">Your monthly attendance & salary summary</p>
        </div>
        <div className="w-40">
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Estimated Salary</p>
          <p className="text-xl font-bold text-[#0F172A] tabular-nums mt-1">
            {formatINR(salary.estimatedNetPaise)}
          </p>
          <p className="text-xs text-[#64748B] mt-1">{salary.payrollStatus}</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Remaining Salary</p>
          <p className="text-xl font-bold text-[#B91C1C] tabular-nums mt-1">
            {formatINR(salary.remainingSalaryPaise)}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Paid: {formatINR(salary.paidThisMonthPaise)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Outstanding Advances</p>
          <p className="text-xl font-bold text-[#B45309] tabular-nums mt-1">
            {formatINR(salary.outstandingAdvancesPaise)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Overtime Hours</p>
          <p className="text-xl font-bold text-[#0F172A] tabular-nums mt-1">{summary.overtimeHours} hrs</p>
          <p className="text-xs text-[#64748B] mt-1">Monday: {summary.mondayHours} hrs</p>
        </div>
      </div>

      <Card title="Attendance Summary">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs tabular-nums">
          <div className="bg-[#f8f8f6] border border-[#e6e6e2] p-2 rounded-sm">
            <div className="text-[#555555]">Present</div>
            <div className="text-base font-bold">{summary.presentFullDays}</div>
          </div>
          <div className="bg-[#f8f8f6] border border-[#e6e6e2] p-2 rounded-sm">
            <div className="text-[#555555]">Half Day</div>
            <div className="text-base font-bold">{summary.halfDays}</div>
          </div>
          <div className="bg-[#f8f8f6] border border-[#e6e6e2] p-2 rounded-sm">
            <div className="text-[#555555]">Paid Leave</div>
            <div className="text-base font-bold">{summary.paidLeaveDays}</div>
          </div>
          <div className="bg-[#f8f8f6] border border-[#e6e6e2] p-2 rounded-sm">
            <div className="text-[#555555]">Weekly Off</div>
            <div className="text-base font-bold">{summary.weeklyOffDays}</div>
          </div>
          <div className="bg-[#f8f8f6] border border-[#e6e6e2] p-2 rounded-sm">
            <div className="text-[#555555]">Holidays</div>
            <div className="text-base font-bold">{summary.paidHolidayDays}</div>
          </div>
          <div className="bg-[#f8f8f6] border border-[#e6e6e2] p-2 rounded-sm">
            <div className="text-[#555555]">Unpaid</div>
            <div className="text-base font-bold text-[#8b1e1e]">{summary.unpaidDays}</div>
          </div>
        </div>
      </Card>

      <Card title="Monthly Calendar">
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 text-xs">
          {calendar.map((day) => {
            const b = STATUS_BADGE[day.effectiveStatus] || { label: '-', tone: 'neutral' };
            const dayNum = day.date.slice(8, 10);
            return (
              <div
                key={day.date}
                className="border border-[#e6e6e2] rounded-sm p-1.5 bg-[#fafaf8] flex flex-col gap-1"
              >
                <div className="flex justify-between items-center font-semibold">
                  <span>{dayNum}</span>
                  {day.isMonday && <span className="text-[10px] text-[#555555]">Mon</span>}
                </div>
                <Badge tone={b.tone} className="text-[10px] px-1 py-0 text-center">
                  {b.label}
                </Badge>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
