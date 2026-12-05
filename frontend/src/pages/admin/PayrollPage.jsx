import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { payrollApi } from '../../api/payroll.api';
import { workerApi } from '../../api/worker.api';
import { paymentApi } from '../../api/payment.api';
import { getErrorMessage } from '../../api/client';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../utils/format';
import { getCurrentMonthIST, getTodayIST, formatDateIST } from '../../utils/date';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import Table from '../../components/ui/Table';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import SalarySlipPrint from '../../components/print/SalarySlipPrint';

const PAYROLL_BADGE = {
  DRAFT: { label: 'Draft', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'info' },
  LOCKED: { label: 'Locked', tone: 'success' },
};

function GeneratePayrollModal({ open, onClose, workers, defaultMonth }) {
  const queryClient = useQueryClient();
  const [workerId, setWorkerId] = useState(workers[0]?._id || '');
  const [month, setMonth] = useState(defaultMonth);
  const [bonuses, setBonuses] = useState('0');
  const [deductions, setDeductions] = useState('0');
  const [deductAdvances, setDeductAdvances] = useState(true);
  const [maxAdvance, setMaxAdvance] = useState('');
  const [notes, setNotes] = useState('');

  const selectedWorkerId = workerId || workers[0]?._id || '';

  const { data: preview, isFetching } = useQuery({
    queryKey: ['payroll-preview', selectedWorkerId, month],
    queryFn: () => payrollApi.preview({ workerId: selectedWorkerId, month }),
    enabled: open && Boolean(selectedWorkerId && month),
  });

  const mutation = useMutation({
    mutationFn: payrollApi.generate,
    onSuccess: () => {
      toast.success('Payroll generated');
      queryClient.invalidateQueries({ queryKey: ['payrolls'] });
      queryClient.invalidateQueries({ queryKey: ['advances'] });
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      workerId: selectedWorkerId,
      month,
      bonusesPaise: rupeesToPaise(bonuses),
      deductionsPaise: rupeesToPaise(deductions),
      deductAdvances,
      notes,
    };
    if (deductAdvances && maxAdvance !== '') {
      payload.maxAdvanceDeductionPaise = rupeesToPaise(maxAdvance);
    }
    mutation.mutate(payload);
  };

  const b = preview?.breakdown;

  return (
    <Modal open={open} onClose={onClose} title="Preview & Generate Payroll" maxWidth="max-w-2xl">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Worker"
            value={selectedWorkerId}
            onChange={(e) => setWorkerId(e.target.value)}
            options={workers.map((w) => ({
              value: w._id,
              label: `${w.name} (${w.employeeCode})`,
            }))}
          />
          <Input
            label="Month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>

        {isFetching ? (
          <Spinner label="Calculating preview..." />
        ) : b ? (
          <div className="bg-[#f8f8f6] border border-[#d4d4d0] rounded-sm p-3 text-sm tabular-nums">
            <div className="mb-2 pb-1.5 border-b border-[#e6e6e2] text-xs font-semibold text-[#1f3a5f]">
              Period Covered:{' '}
              {b.coveredFromDate && b.coveredToDate
                ? `${formatDateIST(b.coveredFromDate)} to ${formatDateIST(b.coveredToDate)}`
                : 'No attendance marked yet'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 text-xs">
              <div>Present: <strong>{b.attendanceSummary.presentFullDays}</strong></div>
              <div>Half Days: <strong>{b.attendanceSummary.halfDays}</strong></div>
              <div>Weekly Offs: <strong>{b.attendanceSummary.weeklyOffDays}</strong></div>
              <div>Paid Holidays: <strong>{b.attendanceSummary.paidHolidayDays}</strong></div>
              <div>Unpaid Days: <strong>{b.attendanceSummary.unpaidDays}</strong></div>
              <div>Overtime: <strong>{b.attendanceSummary.overtimeHours}h</strong></div>
              <div>Monday Hrs: <strong>{b.attendanceSummary.mondayHours}h</strong></div>
              <div>Holiday Hrs: <strong>{b.attendanceSummary.holidayHours}h</strong></div>
            </div>
            <div className="grid grid-cols-2 gap-1 text-xs sm:text-sm border-t border-[#e6e6e2] pt-2">
              <span>Base Earned (Full Month):</span>
              <span className="text-right">{formatINR(b.baseEarnedPaise)}</span>
              <span>Overtime Earnings:</span>
              <span className="text-right">{formatINR(b.overtimeEarningsPaise)}</span>
              <span>Monday Earnings:</span>
              <span className="text-right">{formatINR(b.mondayEarningsPaise)}</span>
              <span>Holiday Earnings:</span>
              <span className="text-right">{formatINR(b.holidayEarningsPaise)}</span>
              <span>Previous Month Balance:</span>
              <span
                className={`text-right font-medium ${
                  preview.previousMonthBalancePaise > 0
                    ? 'text-[#8b1e1e]'
                    : preview.previousMonthBalancePaise < 0
                    ? 'text-[#1b5e20]'
                    : ''
                }`}
              >
                {preview.previousMonthBalancePaise > 0
                  ? `+${formatINR(preview.previousMonthBalancePaise)} (Due)`
                  : preview.previousMonthBalancePaise < 0
                  ? `${formatINR(preview.previousMonthBalancePaise)} (Extra Paid)`
                  : formatINR(0)}
              </span>
              <span>Outstanding Advances Available:</span>
              <span className="text-right text-[#8b1e1e]">
                {formatINR(preview.totalOutstandingAdvancePaise)}
              </span>
            </div>

            {preview.tillDateEstimate && (
              <div className="mt-3 pt-2 border-t border-[#d4d4d0] bg-white p-2.5 rounded-sm">
                <p className="text-xs font-semibold text-[#1f3a5f] mb-1">
                  Payable Till Today ({preview.tillDateEstimate.daysElapsed} /{' '}
                  {preview.tillDateEstimate.daysInMonth} days)
                </p>
                <div className="grid grid-cols-2 gap-1 text-xs">
                  <span>Earned Till Date:</span>
                  <span className="text-right">{formatINR(preview.tillDateEstimate.grossTillDatePaise)}</span>
                  <span>Prev Month Carry-Forward:</span>
                  <span className="text-right">
                    {formatINR(preview.tillDateEstimate.previousMonthBalancePaise)}
                  </span>
                  <span>Paid This Month:</span>
                  <span className="text-right text-[#1b5e20]">
                    -{formatINR(preview.tillDateEstimate.paidThisMonthPaise)}
                  </span>
                  <span className="font-bold">Net Payable Till Now:</span>
                  <span className="text-right font-bold text-[#1f3a5f]">
                    {formatINR(preview.tillDateEstimate.netPayableTillDatePaise)}
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Bonuses (INR)"
            type="number"
            step="0.01"
            min="0"
            value={bonuses}
            onChange={(e) => setBonuses(e.target.value)}
          />
          <Input
            label="Other Deductions (INR)"
            type="number"
            step="0.01"
            min="0"
            value={deductions}
            onChange={(e) => setDeductions(e.target.value)}
          />
        </div>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={deductAdvances}
            onChange={(e) => setDeductAdvances(e.target.checked)}
          />
          <span>Automatically deduct outstanding advances</span>
        </label>

        {deductAdvances && (
          <Input
            label="Max Advance Deduction (INR, leave blank to deduct full available)"
            type="number"
            step="0.01"
            min="0"
            value={maxAdvance}
            onChange={(e) => setMaxAdvance(e.target.value)}
          />
        )}

        <Input label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />

        <div className="flex justify-end gap-2 pt-2 border-t border-[#e6e6e2]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Generating...' : 'Generate / Update Draft'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function PaySalaryModal({ payroll, onClose }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayIST());
  const [method, setMethod] = useState('CASH');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [allowOverpayment, setAllowOverpayment] = useState(false);

  const mutation = useMutation({
    mutationFn: paymentApi.record,
    onSuccess: () => {
      toast.success('Salary payment recorded');
      queryClient.invalidateQueries({ queryKey: ['payrolls'] });
      queryClient.invalidateQueries({ queryKey: ['salary-payments'] });
      setAmount('');
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (!payroll) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const amountPaise = rupeesToPaise(amount || paiseToRupees(payroll.remainingBalancePaise));
    if (amountPaise <= 0) {
      toast.error('Payment amount must be greater than 0');
      return;
    }
    mutation.mutate({
      payrollId: payroll._id,
      date,
      amountPaise,
      method,
      reference,
      notes,
      allowOverpayment,
    });
  };

  return (
    <Modal
      open={Boolean(payroll)}
      onClose={onClose}
      title={`Record Payment: ${payroll.rateSnapshot?.workerName || ''}`}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="bg-[#f8f8f6] border border-[#d4d4d0] p-2.5 text-sm tabular-nums">
          <div className="flex justify-between">
            <span>Net Payable:</span>
            <strong>{formatINR(payroll.netPayablePaise)}</strong>
          </div>
          <div className="flex justify-between">
            <span>Remaining Balance:</span>
            <strong className="text-[#8b1e1e]">{formatINR(payroll.remainingBalancePaise)}</strong>
          </div>
        </div>
        <Input
          label="Amount (INR)"
          type="number"
          step="0.01"
          min="1"
          placeholder={String(paiseToRupees(payroll.remainingBalancePaise))}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input label="Date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        <Select
          label="Method"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          options={[
            { value: 'CASH', label: 'Cash' },
            { value: 'UPI', label: 'UPI' },
            { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
            { value: 'CHEQUE', label: 'Cheque' },
            { value: 'OTHER', label: 'Other' },
          ]}
        />
        <Input label="Reference" value={reference} onChange={(e) => setReference(e.target.value)} />
        <Input label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <label className="flex items-center gap-2 text-xs text-[#555555] cursor-pointer">
          <input
            type="checkbox"
            checked={allowOverpayment}
            onChange={(e) => setAllowOverpayment(e.target.checked)}
          />
          <span>Allow overpayment above remaining balance</span>
        </label>
        <div className="flex justify-end gap-2 pt-2 border-t border-[#e6e6e2]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Record Payment'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function PayrollPage() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(getCurrentMonthIST());
  const [status, setStatus] = useState('all');
  const [genOpen, setGenOpen] = useState(false);
  const [payTarget, setPayTarget] = useState(null);
  const [printTarget, setPrintTarget] = useState(null);

  const { data: workersData } = useQuery({
    queryKey: ['workers', { status: 'active' }],
    queryFn: () => workerApi.list({ status: 'active', limit: 200 }),
  });
  const workers = workersData?.workers || [];

  const { data: payrolls, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['payrolls', { month, status }],
    queryFn: () => payrollApi.list({ month, status }),
  });

  const actionMutation = useMutation({
    mutationFn: ({ type, id, reason }) => {
      if (type === 'approve') return payrollApi.approve(id);
      if (type === 'lock') return payrollApi.lock(id);
      return payrollApi.reopen(id, reason);
    },
    onSuccess: () => {
      toast.success('Payroll status updated');
      queryClient.invalidateQueries({ queryKey: ['payrolls'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleReopen = (p) => {
    const reason = window.prompt('Enter reason to reopen this payroll:');
    if (!reason || reason.trim().length < 3) return;
    actionMutation.mutate({ type: 'reopen', id: p._id, reason: reason.trim() });
  };

  const columns = [
    {
      key: 'worker',
      header: 'Worker',
      render: (p) => (
        <div>
          <div className="font-medium">{p.rateSnapshot?.workerName || p.workerId?.name}</div>
          <div className="text-xs text-[#555555]">
            {p.rateSnapshot?.employeeCode}
            {p.coveredFromDate && p.coveredToDate
              ? ` | ${formatDateIST(p.coveredFromDate)} – ${formatDateIST(p.coveredToDate)}`
              : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'paidDays',
      header: 'Paid Days',
      align: 'right',
      render: (p) => p.attendanceSummary?.paidDays ?? 0,
    },
    {
      key: 'grossEarningsPaise',
      header: 'Gross',
      align: 'right',
      render: (p) => formatINR(p.grossEarningsPaise),
    },
    {
      key: 'previousMonthBalancePaise',
      header: 'Prev Month',
      align: 'right',
      render: (p) => {
        const val = p.previousMonthBalancePaise || 0;
        if (val === 0) return '-';
        return (
          <span className={val > 0 ? 'text-[#8b1e1e]' : 'text-[#1b5e20]'}>
            {val > 0 ? `+${formatINR(val)}` : formatINR(val)}
          </span>
        );
      },
    },
    {
      key: 'advancesDeductedPaise',
      header: 'Advances',
      align: 'right',
      render: (p) => formatINR(p.advancesDeductedPaise),
    },
    {
      key: 'netPayablePaise',
      header: 'Net Payable',
      align: 'right',
      render: (p) => <strong>{formatINR(p.netPayablePaise)}</strong>,
    },
    {
      key: 'totalPaidPaise',
      header: 'Paid',
      align: 'right',
      render: (p) => formatINR(p.totalPaidPaise),
    },
    {
      key: 'remainingBalancePaise',
      header: 'Balance',
      align: 'right',
      render: (p) => {
        const closing = p.closingBalancePaise ?? p.remainingBalancePaise;
        if (closing < 0) {
          return (
            <span className="font-bold text-[#1f3a5f]">
              Extra {formatINR(Math.abs(closing))}
            </span>
          );
        }
        return (
          <span className={closing > 0 ? 'font-bold text-[#8b1e1e]' : 'text-[#1b5e20]'}>
            {formatINR(closing)}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => (
        <Badge tone={PAYROLL_BADGE[p.status]?.tone || 'neutral'}>
          {PAYROLL_BADGE[p.status]?.label || p.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex items-center gap-1 whitespace-nowrap">
          <Button size="sm" variant="secondary" onClick={() => setPrintTarget(p)}>
            Slip
          </Button>
          {p.status === 'DRAFT' && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => actionMutation.mutate({ type: 'approve', id: p._id })}
            >
              Approve
            </Button>
          )}
          {p.status !== 'LOCKED' && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => actionMutation.mutate({ type: 'lock', id: p._id })}
            >
              Lock
            </Button>
          )}
          {p.status !== 'DRAFT' && (
            <Button size="sm" variant="secondary" onClick={() => handleReopen(p)}>
              Reopen
            </Button>
          )}
          {p.remainingBalancePaise > 0 && (
            <Button size="sm" onClick={() => setPayTarget(p)}>
              Pay
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-xl px-6 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">Payroll</h1>
          <p className="text-sm sm:text-[15px] text-[#64748B] mt-1">
            Generate monthly salary statements, approve, lock, and print salary slips
          </p>
        </div>
        <Button size="lg" onClick={() => setGenOpen(true)} disabled={!workers.length}>
          Generate / Preview Payroll
        </Button>
      </div>

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-44">
            <Input label="Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>
          <div className="w-44">
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: 'all', label: 'All' },
                { value: 'DRAFT', label: 'Draft' },
                { value: 'APPROVED', label: 'Approved' },
                { value: 'LOCKED', label: 'Locked' },
              ]}
            />
          </div>
        </div>
      </Card>

      {isLoading ? (
        <Spinner label="Loading payrolls..." />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={refetch} />
      ) : (
        <Table
          columns={columns}
          data={payrolls || []}
          emptyMessage="No payrolls generated for this month yet."
        />
      )}

      <GeneratePayrollModal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        workers={workers}
        defaultMonth={month}
      />

      <PaySalaryModal payroll={payTarget} onClose={() => setPayTarget(null)} />

      <SalarySlipPrint payroll={printTarget} onClose={() => setPrintTarget(null)} />
    </div>
  );
}
