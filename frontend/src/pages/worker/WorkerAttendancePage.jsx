import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { attendanceApi } from '../../api/attendance.api';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import { formatINR } from '../../utils/format';
import { formatDateIST, getCurrentMonthIST } from '../../utils/date';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import { STATUS_BADGE } from '../admin/AttendancePage';

export default function WorkerAttendancePage() {
  const { user } = useAuth();
  const [month, setMonth] = useState(getCurrentMonthIST());

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['attendance', 'monthly', month, user?.id],
    queryFn: () => attendanceApi.getMonthly({ month, workerId: user.id }),
    enabled: Boolean(user?.id),
  });

  if (isLoading) return <Spinner label="Loading attendance..." />;
  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold text-[#1a1a1a]">My Attendance</h1>
        <div className="w-40">
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
      </div>

      <div className="bg-white border border-[#d4d4d0] rounded-sm overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-[#f2f2ef] border-b border-[#d4d4d0]">
              <th className="px-3 py-2 text-left">Date</th>
              <th className="px-3 py-2 text-left">Status</th>
              <th className="px-3 py-2 text-right">Hours</th>
              <th className="px-3 py-2 text-right">OT Hrs</th>
              <th className="px-3 py-2 text-right">Extra Pay</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {data?.calendar?.map((day) => {
              const b = STATUS_BADGE[day.effectiveStatus] || {
                label: day.effectiveStatus || '-',
                tone: 'neutral',
              };
              const r = day.record;
              const extraPay =
                (r?.overtimePayPaise || 0) + (r?.mondayPayPaise || 0) + (r?.holidayPayPaise || 0);
              return (
                <tr key={day.date} className="border-b border-[#e6e6e2] last:border-b-0">
                  <td className="px-3 py-2">
                    <div>{formatDateIST(day.date)}</div>
                    <div className="text-xs text-[#555555]">
                      {day.isMonday ? 'Monday (Weekly Off)' : day.holiday ? day.holiday.name : ''}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={b.tone}>{b.label}</Badge>
                  </td>
                  <td className="px-3 py-2 text-right">{r ? r.actualHours : '-'}</td>
                  <td className="px-3 py-2 text-right">{r ? r.overtimeHours : '-'}</td>
                  <td className="px-3 py-2 text-right">{r ? formatINR(extraPay) : '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
