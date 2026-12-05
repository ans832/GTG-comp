import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { advanceApi } from '../../api/advance.api';
import { workerApi } from '../../api/worker.api';
import { getErrorMessage } from '../../api/client';
import { formatINR, rupeesToPaise } from '../../utils/format';
import { formatDateIST, getTodayIST } from '../../utils/date';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Table from '../../components/ui/Table';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

function AddAdvanceModal({ open, onClose, workers }) {
  const queryClient = useQueryClient();
  const [workerId, setWorkerId] = useState(workers[0]?._id || '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayIST());
  const [paymentMode, setPaymentMode] = useState('CASH');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  const mutation = useMutation({
    mutationFn: advanceApi.create,
    onSuccess: () => {
      toast.success('Salary advance recorded');
      queryClient.invalidateQueries({ queryKey: ['advances'] });
      setAmount('');
      setReference('');
      setNotes('');
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const targetWorker = workerId || workers[0]?._id;
    if (!targetWorker) {
      toast.error('Select a worker');
      return;
    }
    const amountPaise = rupeesToPaise(amount);
    if (amountPaise <= 0) {
      toast.error('Enter a valid amount greater than 0');
      return;
    }
    mutation.mutate({
      workerId: targetWorker,
      amountPaise,
      date,
      paymentMode,
      reference,
      notes,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Record Salary Advance">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Select
          label="Worker"
          required
          value={workerId || workers[0]?._id || ''}
          onChange={(e) => setWorkerId(e.target.value)}
          options={workers.map((w) => ({
            value: w._id,
            label: `${w.name} (${w.employeeCode})`,
          }))}
        />
        <Input
          label="Amount (INR)"
          type="number"
          step="0.01"
          min="1"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input
          label="Date"
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <Select
          label="Payment Mode"
          value={paymentMode}
          onChange={(e) => setPaymentMode(e.target.value)}
          options={[
            { value: 'CASH', label: 'Cash' },
            { value: 'UPI', label: 'UPI' },
            { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
            { value: 'CHEQUE', label: 'Cheque' },
            { value: 'OTHER', label: 'Other' },
          ]}
        />
        <Input
          label="Reference"
          placeholder="Receipt / UTR / Cheque No."
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />
        <Input
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <div className="flex justify-end gap-2 pt-2 border-t border-[#e6e6e2]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Record Advance'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdvancesPage() {
  const [workerId, setWorkerId] = useState('');
  const [status, setStatus] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  const { data: workersData } = useQuery({
    queryKey: ['workers', { status: 'active' }],
    queryFn: () => workerApi.list({ status: 'active', limit: 200 }),
  });

  const workers = workersData?.workers || [];

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['advances', { workerId, status }],
    queryFn: () => advanceApi.list({ workerId: workerId || undefined, status }),
  });

  const columns = [
    { key: 'date', header: 'Date', render: (a) => formatDateIST(a.date) },
    {
      key: 'worker',
      header: 'Worker',
      render: (a) => `${a.workerId?.name || '-'} (${a.workerId?.employeeCode || '-'})`,
    },
    {
      key: 'amountPaise',
      header: 'Advance Amount',
      align: 'right',
      render: (a) => formatINR(a.amountPaise),
    },
    {
      key: 'deductedPaise',
      header: 'Deducted',
      align: 'right',
      render: (a) => formatINR(a.deductedPaise),
    },
    {
      key: 'remainingPaise',
      header: 'Remaining',
      align: 'right',
      render: (a) => <strong>{formatINR(a.remainingPaise)}</strong>,
    },
    { key: 'paymentMode', header: 'Mode' },
    { key: 'reference', header: 'Reference', render: (a) => a.reference || '-' },
    {
      key: 'status',
      header: 'Status',
      render: (a) => {
        const tone =
          a.status === 'DEDUCTED' ? 'success' : a.status === 'PARTIALLY_DEDUCTED' ? 'warning' : 'danger';
        return <Badge tone={tone}>{a.status.replace('_', ' ')}</Badge>;
      },
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1a1a1a]">Salary Advances</h1>
          <p className="text-sm text-[#555555]">
            Track worker advances and automatic one-time deduction in payroll
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} disabled={!workers.length}>
          <Plus className="w-4 h-4" />
          <span>Record Advance</span>
        </Button>
      </div>

      {data?.summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white border border-[#d4d4d0] rounded-sm p-3">
            <p className="text-xs text-[#555555]">Total Given</p>
            <p className="text-lg font-bold tabular-nums">{formatINR(data.summary.totalGivenPaise)}</p>
          </div>
          <div className="bg-white border border-[#d4d4d0] rounded-sm p-3">
            <p className="text-xs text-[#555555]">Total Deducted</p>
            <p className="text-lg font-bold tabular-nums">{formatINR(data.summary.totalDeductedPaise)}</p>
          </div>
          <div className="bg-white border border-[#d4d4d0] rounded-sm p-3">
            <p className="text-xs text-[#555555]">Outstanding Advances</p>
            <p className="text-lg font-bold text-[#8b1e1e] tabular-nums">
              {formatINR(data.summary.totalRemainingPaise)}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#d4d4d0] rounded-sm p-3 flex flex-wrap items-end gap-3">
        <div className="w-60">
          <Select
            label="Worker"
            value={workerId}
            onChange={(e) => setWorkerId(e.target.value)}
            options={[
              { value: '', label: 'All Workers' },
              ...workers.map((w) => ({ value: w._id, label: `${w.name} (${w.employeeCode})` })),
            ]}
          />
        </div>
        <div className="w-48">
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: 'all', label: 'All' },
              { value: 'OPEN', label: 'Open' },
              { value: 'PARTIALLY_DEDUCTED', label: 'Partially Deducted' },
              { value: 'DEDUCTED', label: 'Deducted' },
            ]}
          />
        </div>
      </div>

      {isLoading ? (
        <Spinner label="Loading advances..." />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={refetch} />
      ) : (
        <Table columns={columns} data={data?.advances || []} emptyMessage="No salary advances recorded." />
      )}

      <AddAdvanceModal open={modalOpen} onClose={() => setModalOpen(false)} workers={workers} />
    </div>
  );
}
