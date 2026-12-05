import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { paymentApi } from '../../api/payment.api';
import { getErrorMessage } from '../../api/client';
import { formatINR, rupeesToPaise } from '../../utils/format';
import { formatDateIST, getCurrentMonthIST, getTodayIST } from '../../utils/date';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Table from '../../components/ui/Table';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

function CorrectionModal({ payment, onClose }) {
  const queryClient = useQueryClient();
  const [adjustment, setAdjustment] = useState('');
  const [date, setDate] = useState(getTodayIST());
  const [method, setMethod] = useState('CASH');
  const [reason, setReason] = useState('');

  const mutation = useMutation({
    mutationFn: (payload) => paymentApi.correct(payment._id, payload),
    onSuccess: () => {
      toast.success('Correction entry recorded');
      queryClient.invalidateQueries({ queryKey: ['salary-payments'] });
      queryClient.invalidateQueries({ queryKey: ['payrolls'] });
      setAdjustment('');
      setReason('');
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (!payment) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const adjustmentPaise = rupeesToPaise(adjustment);
    if (adjustmentPaise === 0) {
      toast.error('Adjustment cannot be zero');
      return;
    }
    if (reason.trim().length < 3) {
      toast.error('Provide a clear reason for correction');
      return;
    }
    mutation.mutate({
      date,
      adjustmentPaise,
      method,
      reason: reason.trim(),
    });
  };

  return (
    <Modal open={Boolean(payment)} onClose={onClose} title="Record Audited Payment Correction">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <p className="text-xs text-[#555555]">
          Original payment: <strong>{formatINR(payment.amountPaise)}</strong> on{' '}
          {formatDateIST(payment.date)}. Enter a negative value (e.g. -500) to reverse or reduce.
        </p>
        <Input
          label="Adjustment Amount (INR)"
          type="number"
          step="0.01"
          required
          value={adjustment}
          onChange={(e) => setAdjustment(e.target.value)}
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
        <Input
          label="Reason"
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Why is this correction needed?"
        />
        <div className="flex justify-end gap-2 pt-2 border-t border-[#e6e6e2]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Save Correction'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function SalaryPaymentsPage() {
  const [month, setMonth] = useState(getCurrentMonthIST());
  const [correctTarget, setCorrectTarget] = useState(null);

  const { data: payments, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['salary-payments', { month }],
    queryFn: () => paymentApi.list({ month: month || undefined }),
  });

  const columns = [
    { key: 'date', header: 'Date', render: (p) => formatDateIST(p.date) },
    {
      key: 'worker',
      header: 'Worker',
      render: (p) => `${p.workerId?.name || '-'} (${p.workerId?.employeeCode || '-'})`,
    },
    { key: 'month', header: 'Payroll Month' },
    {
      key: 'amountPaise',
      header: 'Amount',
      align: 'right',
      render: (p) => (
        <span className={p.amountPaise < 0 ? 'text-[#8b1e1e] font-semibold' : 'font-semibold'}>
          {formatINR(p.amountPaise)}
        </span>
      ),
    },
    { key: 'method', header: 'Method' },
    { key: 'reference', header: 'Reference', render: (p) => p.reference || '-' },
    {
      key: 'type',
      header: 'Entry Type',
      render: (p) =>
        p.isCorrection ? <Badge tone="warning">Correction</Badge> : <Badge tone="success">Payment</Badge>,
    },
    { key: 'notes', header: 'Notes', render: (p) => p.notes || '-' },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) =>
        !p.isCorrection ? (
          <Button size="sm" variant="secondary" onClick={() => setCorrectTarget(p)}>
            Correct
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white border border-[#E2E8F0] rounded-xl px-6 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">Salary Payments</h1>
        <p className="text-sm sm:text-[15px] text-[#64748B] mt-1">
          Immutable salary payment ledger. Record payments from the Payroll page or add audited corrections here.
        </p>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 flex items-end gap-4">
        <div className="w-48">
          <Input label="Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
      </div>

      {isLoading ? (
        <Spinner label="Loading salary payments..." />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={refetch} />
      ) : (
        <Table
          columns={columns}
          data={payments || []}
          emptyMessage="No salary payments recorded for this month."
        />
      )}

      <CorrectionModal payment={correctTarget} onClose={() => setCorrectTarget(null)} />
    </div>
  );
}
