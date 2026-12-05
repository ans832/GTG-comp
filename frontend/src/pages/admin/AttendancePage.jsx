import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { attendanceApi } from '../../api/attendance.api';
import { workerApi } from '../../api/worker.api';
import { getErrorMessage } from '../../api/client';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../utils/format';
import {
  formatDateIST,
  formatDateTimeIST,
  getCurrentMonthIST,
  getTodayIST,
} from '../../utils/date';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

const STATUS_OPTIONS = [
  { value: 'PRESENT_FULL', label: 'Present' },
  { value: 'HALF_DAY', label: 'Half Day' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'PAID_LEAVE', label: 'Paid Leave' },
  { value: 'UNPAID_LEAVE', label: 'Unpaid Leave' },
  { value: 'WEEKLY_OFF', label: 'Weekly Off' },
  { value: 'HOLIDAY', label: 'Holiday' },
];

export const STATUS_BADGE = {
  PRESENT_FULL: { label: 'Present', tone: 'success' },
  HALF_DAY: { label: 'Half Day', tone: 'warning' },
  ABSENT: { label: 'Absent', tone: 'danger' },
  PAID_LEAVE: { label: 'Paid Leave', tone: 'info' },
  UNPAID_LEAVE: { label: 'Unpaid Leave', tone: 'danger' },
  WEEKLY_OFF: { label: 'Weekly Off', tone: 'neutral' },
  HOLIDAY: { label: 'Holiday', tone: 'info' },
};

function EditAttendanceModal({ record, workerName, onClose, onSaved }) {
  const [status, setStatus] = useState(record?.status || 'PRESENT_FULL');
  const [checkIn, setCheckIn] = useState(record?.checkIn || '');
  const [checkOut, setCheckOut] = useState(record?.checkOut || '');
  const [actualHours, setActualHours] = useState(record?.actualHours ?? 0);
  const [overtimeHoursOverride, setOvertimeHoursOverride] = useState(
    record?.isOvertimeOverridden ? String(record.overtimeHours) : ''
  );
  const [overtimeRate, setOvertimeRate] = useState(paiseToRupees(record?.overtimeHourlyRatePaise));
  const [mondayRate, setMondayRate] = useState(paiseToRupees(record?.mondayHourlyRatePaise));
  const [holidayRate, setHolidayRate] = useState(paiseToRupees(record?.holidayHourlyRatePaise));
  const [notes, setNotes] = useState(record?.notes || '');

  const { data: auditLogs } = useQuery({
    queryKey: ['attendance-audit', record?._id],
    queryFn: () => attendanceApi.getAuditHistory(record._id),
    enabled: Boolean(record?._id),
  });

  const mutation = useMutation({
    mutationFn: (payload) => attendanceApi.update(record._id, payload),
    onSuccess: () => {
      toast.success('Attendance updated');
      onSaved();
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (!record) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate({
      status,
      checkIn,
      checkOut,
      actualHours: Number(actualHours),
      overtimeHoursOverride:
        overtimeHoursOverride === '' ? null : Number(overtimeHoursOverride),
      overtimeHourlyRatePaiseOverride: rupeesToPaise(overtimeRate),
      mondayHourlyRatePaiseOverride: rupeesToPaise(mondayRate),
      holidayHourlyRatePaiseOverride: rupeesToPaise(holidayRate),
      notes,
    });
  };

  return (
    <Modal
      open={Boolean(record)}
      onClose={onClose}
      title={`Edit Attendance: ${workerName} (${formatDateIST(record.date)})`}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={STATUS_OPTIONS}
          />
          <Input
            label="Actual Worked Hours"
            type="number"
            step="0.25"
            min="0"
            max="24"
            value={actualHours}
            onChange={(e) => setActualHours(e.target.value)}
          />
          <Input
            label="Check-In (HH:mm)"
            type="time"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
          />
          <Input
            label="Check-Out (HH:mm)"
            type="time"
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
          />
          <Input
            label="Overtime Hours Override (blank = auto)"
            type="number"
            step="0.25"
            min="0"
            max="24"
            value={overtimeHoursOverride}
            onChange={(e) => setOvertimeHoursOverride(e.target.value)}
          />
          <Input
            label="Overtime Rate (INR/hr)"
            type="number"
            step="0.01"
            min="0"
            value={overtimeRate}
            onChange={(e) => setOvertimeRate(e.target.value)}
          />
          <Input
            label="Monday Rate (INR/hr)"
            type="number"
            step="0.01"
            min="0"
            value={mondayRate}
            onChange={(e) => setMondayRate(e.target.value)}
          />
          <Input
            label="Holiday Rate (INR/hr)"
            type="number"
            step="0.01"
            min="0"
            value={holidayRate}
            onChange={(e) => setHolidayRate(e.target.value)}
          />
        </div>
        <Input
          label="Edit Reason / Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional note or reason for change"
        />

        <div className="flex justify-end gap-2 pt-2 border-t border-[#e6e6e2]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>

      {auditLogs && auditLogs.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[#d4d4d0]">
          <h4 className="text-sm font-semibold text-[#1a1a1a] mb-2">Audit History</h4>
          <div className="flex flex-col gap-2 max-h-40 overflow-y-auto text-xs">
            {auditLogs.map((log) => (
              <div key={log._id} className="bg-[#f8f8f6] border border-[#e6e6e2] p-2 rounded-sm">
                <div className="flex justify-between font-medium">
                  <span>{log.action}</span>
                  <span className="text-[#555555]">{formatDateTimeIST(log.createdAt)}</span>
                </div>
                <p className="text-[#555555]">By: {log.actorName}</p>
                {log.after?.status && (
                  <p>
                    Status: {log.before?.status || '-'} → {log.after.status} | Hours:{' '}
                    {log.after.actualHours ?? '-'}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

function calcHoursFromTimes(checkIn, checkOut) {
  if (!checkIn || !checkOut) return null;
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  if (Number.isNaN(inH) || Number.isNaN(outH)) return null;
  let startMins = inH * 60 + inM;
  let endMins = outH * 60 + outM;
  if (endMins < startMins) endMins += 24 * 60;
  return Number(((endMins - startMins) / 60).toFixed(2));
}

function DailyAttendanceTab() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(getTodayIST());
  const [drafts, setDrafts] = useState({});
  const [editingRow, setEditingRow] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['attendance', 'daily', date],
    queryFn: () => attendanceApi.getDaily(date),
  });

  useEffect(() => {
    if (!data?.rows) return;
    const next = {};
    for (const row of data.rows) {
      const att = row.attendance;
      const w = row.worker;
      const defaultStatus = att?.status || row.suggestedStatus || 'PRESENT_FULL';
      const defaultIn = att?.checkIn || (defaultStatus === 'ABSENT' || defaultStatus === 'UNPAID_LEAVE' ? '' : w.defaultCheckIn || '09:00');
      const defaultOut = att?.checkOut || (defaultStatus === 'ABSENT' || defaultStatus === 'UNPAID_LEAVE' ? '' : w.defaultCheckOut || '19:00');
      const computedHrs = calcHoursFromTimes(defaultIn, defaultOut);
      const initialHours = att
        ? String(att.actualHours)
        : defaultStatus === 'WEEKLY_OFF' || defaultStatus === 'HOLIDAY' || defaultStatus === 'ABSENT' || defaultStatus === 'UNPAID_LEAVE' || defaultStatus === 'PAID_LEAVE'
        ? '0'
        : String(computedHrs ?? w.standardDailyHours ?? 10);

      next[w._id] = {
        status: defaultStatus,
        checkIn: defaultIn,
        checkOut: defaultOut,
        actualHours: initialHours,
        notes: att?.notes || '',
      };
    }
    setDrafts(next);
  }, [data]);

  const bulkMutation = useMutation({
    mutationFn: attendanceApi.bulkMark,
    onSuccess: (records) => {
      toast.success(`Saved attendance for ${records.length} worker(s)`);
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const singleMarkMutation = useMutation({
    mutationFn: attendanceApi.mark,
    onSuccess: () => {
      toast.success('Attendance marked');
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const unmarkMutation = useMutation({
    mutationFn: attendanceApi.unmark,
    onSuccess: () => {
      toast.success('Attendance unmarked');
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateDraft = (worker, field, value) => {
    const workerId = worker._id;
    setDrafts((prev) => {
      const current = prev[workerId] || {};
      const nextRow = { ...current, [field]: value };

      if (field === 'checkIn' || field === 'checkOut') {
        const hrs = calcHoursFromTimes(nextRow.checkIn, nextRow.checkOut);
        if (hrs !== null) {
          nextRow.actualHours = String(hrs);
        }
      } else if (field === 'status') {
        if (value === 'ABSENT' || value === 'UNPAID_LEAVE' || value === 'PAID_LEAVE') {
          nextRow.actualHours = '0';
        } else if (value === 'HALF_DAY') {
          nextRow.actualHours = String(Number(((worker.standardDailyHours || 10) / 2).toFixed(2)));
        } else if (value === 'PRESENT_FULL') {
          const ci = nextRow.checkIn || worker.defaultCheckIn || '09:00';
          const co = nextRow.checkOut || worker.defaultCheckOut || '19:00';
          nextRow.checkIn = ci;
          nextRow.checkOut = co;
          const hrs = calcHoursFromTimes(ci, co);
          nextRow.actualHours = String(hrs ?? worker.standardDailyHours ?? 10);
        }
      }

      return { ...prev, [workerId]: nextRow };
    });
  };

  const applyBulkStatus = (status) => {
    setDrafts((prev) => {
      const updated = { ...prev };
      for (const id of Object.keys(updated)) {
        updated[id] = { ...updated[id], status };
      }
      return updated;
    });
  };

  const handleSaveAll = () => {
    if (!data?.rows?.length) return;
    const entries = data.rows.map((row) => {
      const d = drafts[row.worker._id] || {};
      const entry = {
        workerId: row.worker._id,
        status: d.status || 'PRESENT_FULL',
        checkIn: d.checkIn || '',
        checkOut: d.checkOut || '',
        notes: d.notes || '',
      };
      if (d.actualHours !== '' && d.actualHours !== undefined) {
        entry.actualHours = Number(d.actualHours);
      }
      return entry;
    });
    bulkMutation.mutate({ date, entries });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-48">
            <Input
              label="Attendance Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <Button
            variant="secondary"
            size="md"
            onClick={() => applyBulkStatus(data?.isMonday ? 'WEEKLY_OFF' : 'PRESENT_FULL')}
          >
            Mark All {data?.isMonday ? 'Weekly Off' : 'Present'}
          </Button>
        </div>

        <Button onClick={handleSaveAll} disabled={bulkMutation.isPending || !data?.rows?.length}>
          {bulkMutation.isPending ? 'Saving...' : 'Save All Attendance'}
        </Button>
      </div>

      {data?.isMonday && (
        <Alert type="info">
          <strong>Monday (Paid Weekly Off):</strong> Every Monday is automatically a paid weekly off.
          If a worker works today, enter their worked hours to calculate Monday pay.
        </Alert>
      )}

      {data?.holiday && (
        <Alert type="info">
          <strong>Holiday — {data.holiday.name}:</strong>{' '}
          {data.holiday.isPaid ? 'Paid Holiday' : 'Unpaid Holiday'}.
          {data.holiday.notes ? ` (${data.holiday.notes})` : ''}
        </Alert>
      )}

      {isLoading ? (
        <Spinner label="Loading daily attendance..." />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={refetch} />
      ) : !data?.rows?.length ? (
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
          No active workers found. Add workers first.
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Worker</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Status</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Check-In</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Check-Out</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Hours</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">OT / Extra Pay</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Saved</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
              {data.rows.map((row) => {
                const w = row.worker;
                const att = row.attendance;
                const d = drafts[w._id] || {
                  status: 'PRESENT_FULL',
                  checkIn: w.defaultCheckIn || '09:00',
                  checkOut: w.defaultCheckOut || '19:00',
                  actualHours: String(w.standardDailyHours || 10),
                };

                // Live preview of extra hours & pay from current draft
                const hrsNum = Number(d.actualHours || 0);
                let previewOtHrs = 0;
                let previewPayPaise = 0;
                if (data.isMonday && hrsNum > 0) {
                  previewOtHrs = hrsNum;
                  previewPayPaise = Math.round(hrsNum * (w.mondayHourlyRatePaise || 0));
                } else if ((data.holiday || d.status === 'HOLIDAY') && hrsNum > 0) {
                  previewOtHrs = hrsNum;
                  previewPayPaise = Math.round(hrsNum * (w.holidayHourlyRatePaise || 0));
                } else if (d.status === 'PRESENT_FULL') {
                  previewOtHrs = Math.max(0, Number((hrsNum - (w.standardDailyHours || 10)).toFixed(2)));
                  previewPayPaise = Math.round(previewOtHrs * (w.overtimeHourlyRatePaise || 0));
                }

                const savedExtraPay =
                  (att?.overtimePayPaise || 0) +
                  (att?.mondayPayPaise || 0) +
                  (att?.holidayPayPaise || 0);

                return (
                  <tr key={w._id} className="border-b border-[#e6e6e2] last:border-b-0">
                    <td className="px-3 py-2">
                      <div className="font-medium">{w.name}</div>
                      <div className="text-xs text-[#555555]">
                        {w.employeeCode} (Std: {w.standardDailyHours}h)
                      </div>
                    </td>
                    <td className="px-3 py-2 min-w-[140px]">
                      <select
                        value={d.status}
                        onChange={(e) => updateDraft(w, 'status', e.target.value)}
                        className="w-full bg-white border border-[#c8c8c2] rounded-sm px-2 py-1 text-sm"
                      >
                        {STATUS_OPTIONS.filter((opt) =>
                          data.isMonday
                            ? opt.value !== 'ABSENT' && opt.value !== 'UNPAID_LEAVE'
                            : true
                        ).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="time"
                        value={d.checkIn}
                        onChange={(e) => updateDraft(w, 'checkIn', e.target.value)}
                        className="bg-white border border-[#c8c8c2] rounded-sm px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="time"
                        value={d.checkOut}
                        onChange={(e) => updateDraft(w, 'checkOut', e.target.value)}
                        className="bg-white border border-[#c8c8c2] rounded-sm px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        max="24"
                        placeholder={String(w.standardDailyHours)}
                        value={d.actualHours}
                        onChange={(e) => updateDraft(w, 'actualHours', e.target.value)}
                        className="w-20 text-right bg-white border border-[#c8c8c2] rounded-sm px-2 py-1 text-sm tabular-nums"
                      />
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      <div>
                        <div className="font-medium">
                          {formatINR(att ? savedExtraPay : previewPayPaise)}
                        </div>
                        <div className="text-xs text-[#555555]">
                          {att ? (
                            <>
                              {att.overtimeHours > 0 ? `OT: ${att.overtimeHours}h ` : ''}
                              {att.mondayWorkedHours > 0 ? `Mon: ${att.mondayWorkedHours}h ` : ''}
                              {att.holidayWorkedHours > 0 ? `Hol: ${att.holidayWorkedHours}h` : ''}
                            </>
                          ) : previewOtHrs > 0 ? (
                            `+${previewOtHrs}h extra`
                          ) : (
                            '0h extra'
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      {att ? (
                        <Badge tone={STATUS_BADGE[att.status]?.tone || 'neutral'}>
                          {STATUS_BADGE[att.status]?.label || att.status}
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Not Marked</Badge>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {att ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setEditingRow({ record: att, workerName: w.name })}
                          >
                            Edit / Audit
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={unmarkMutation.isPending}
                            onClick={() => unmarkMutation.mutate(att._id)}
                          >
                            Unmark
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          disabled={singleMarkMutation.isPending}
                          onClick={() =>
                            singleMarkMutation.mutate({
                              workerId: w._id,
                              date,
                              status: d.status || 'PRESENT_FULL',
                              checkIn: d.checkIn || '',
                              checkOut: d.checkOut || '',
                              actualHours: Number(d.actualHours || 0),
                              notes: d.notes || '',
                            })
                          }
                        >
                          Mark
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}

      <EditAttendanceModal
        record={editingRow?.record}
        workerName={editingRow?.workerName}
        onClose={() => setEditingRow(null)}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ['attendance'] })}
      />
    </div>
  );
}

function MonthlyCalendarTab() {
  const [month, setMonth] = useState(getCurrentMonthIST());
  const [workerId, setWorkerId] = useState('');

  const { data: workersData } = useQuery({
    queryKey: ['workers', { status: 'all' }],
    queryFn: () => workerApi.list({ status: 'all', limit: 200 }),
  });

  const workers = workersData?.workers || [];
  const selectedWorkerId = workerId || workers[0]?._id || '';

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['attendance', 'monthly', month, selectedWorkerId],
    queryFn: () => attendanceApi.getMonthly({ month, workerId: selectedWorkerId }),
    enabled: Boolean(selectedWorkerId),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-white border border-[#d4d4d0] rounded-sm p-3 flex flex-wrap items-end gap-3">
        <div className="w-44">
          <Input
            label="Month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
        <div className="w-64">
          <Select
            label="Worker"
            value={selectedWorkerId}
            onChange={(e) => setWorkerId(e.target.value)}
            options={workers.map((w) => ({
              value: w._id,
              label: `${w.name} (${w.employeeCode})`,
            }))}
          />
        </div>
      </div>

      {!selectedWorkerId ? (
        <div className="bg-white border border-[#d4d4d0] rounded-sm p-6 text-sm text-[#555555]">
          Select a worker to view their monthly attendance calendar.
        </div>
      ) : isLoading ? (
        <Spinner label="Loading monthly calendar..." />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={refetch} />
      ) : (
        <div className="bg-white border border-[#d4d4d0] rounded-sm overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[#f2f2ef] border-b border-[#d4d4d0]">
                <th className="px-3 py-2 text-left font-semibold">Date</th>
                <th className="px-3 py-2 text-left font-semibold">Day Type</th>
                <th className="px-3 py-2 text-left font-semibold">Status</th>
                <th className="px-3 py-2 text-right font-semibold">Worked Hrs</th>
                <th className="px-3 py-2 text-right font-semibold">Overtime Hrs</th>
                <th className="px-3 py-2 text-right font-semibold">Extra Pay</th>
                <th className="px-3 py-2 text-left font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody>
              {data?.calendar?.map((day) => {
                const badge = STATUS_BADGE[day.effectiveStatus] || {
                  label: day.effectiveStatus || 'Not Marked',
                  tone: 'neutral',
                };
                const r = day.record;
                const extraPay =
                  (r?.overtimePayPaise || 0) +
                  (r?.mondayPayPaise || 0) +
                  (r?.holidayPayPaise || 0);

                return (
                  <tr key={day.date} className="border-b border-[#e6e6e2] last:border-b-0">
                    <td className="px-3 py-2">{formatDateIST(day.date)}</td>
                    <td className="px-3 py-2 text-xs text-[#555555]">
                      {day.isMonday
                        ? 'Monday (Weekly Off)'
                        : day.holiday
                        ? `Holiday: ${day.holiday.name}`
                        : 'Working Day'}
                    </td>
                    <td className="px-3 py-2">
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {r ? r.actualHours : '-'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {r ? r.overtimeHours : '-'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {r ? formatINR(extraPay) : '-'}
                    </td>
                    <td className="px-3 py-2 text-xs text-[#64748B]">{r?.notes || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AttendancePage() {
  const [tab, setTab] = useState('daily');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-xl px-6 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
            Attendance &amp; Overtime
          </h1>
          <p className="text-sm sm:text-[15px] text-[#64748B] mt-1">
            Mark daily attendance, bulk save, override overtime, and view monthly calendars
          </p>
        </div>
        <div className="inline-flex p-1 border border-[#E2E8F0] rounded-lg bg-[#F1F5F9]">
          <button
            type="button"
            onClick={() => setTab('daily')}
            className={`px-3.5 py-1.5 text-sm rounded-md transition-all cursor-pointer ${
              tab === 'daily'
                ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                : 'text-[#64748B] font-medium hover:text-[#0F172A]'
            }`}
          >
            Daily Attendance
          </button>
          <button
            type="button"
            onClick={() => setTab('monthly')}
            className={`px-3.5 py-1.5 text-sm rounded-md transition-all cursor-pointer ${
              tab === 'monthly'
                ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                : 'text-[#64748B] font-medium hover:text-[#0F172A]'
            }`}
          >
            Monthly Calendar
          </button>
        </div>
      </div>

      {tab === 'daily' ? <DailyAttendanceTab /> : <MonthlyCalendarTab />}
    </div>
  );
}
