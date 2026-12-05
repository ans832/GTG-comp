import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { partyApi } from '../../api/party.api';
import { getErrorMessage } from '../../api/client';
import { formatINR, rupeesToPaise } from '../../utils/format';
import { formatDateIST, formatMonthLabel, getTodayIST } from '../../utils/date';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

function RecordSupplyModal({ open, onClose, partyId }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(getTodayIST());
  const [challanNumber, setChallanNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ itemName: '', quantity: '1', unit: 'pcs', rate: '' }]);

  const mutation = useMutation({
    mutationFn: (payload) => partyApi.recordSupply(partyId, payload),
    onSuccess: () => {
      toast.success('Goods supply recorded');
      queryClient.invalidateQueries({ queryKey: ['party-ledger', partyId] });
      queryClient.invalidateQueries({ queryKey: ['parties'] });
      setChallanNumber('');
      setNotes('');
      setItems([{ itemName: '', quantity: '1', unit: 'pcs', rate: '' }]);
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateItem = (idx, field, val) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item)));
  };

  const addItem = () => {
    setItems((prev) => [...prev, { itemName: '', quantity: '1', unit: 'pcs', rate: '' }]);
  };

  const removeItem = (idx) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const totalPaise = items.reduce(
    (sum, i) => sum + Math.round(Number(i.quantity || 0) * rupeesToPaise(i.rate || 0)),
    0
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const formattedItems = items.map((i) => ({
      itemName: i.itemName.trim(),
      quantity: Number(i.quantity),
      unit: i.unit.trim(),
      ratePaise: rupeesToPaise(i.rate),
    }));
    if (formattedItems.some((i) => !i.itemName || i.quantity <= 0 || !i.unit)) {
      toast.error('Fill all item details with valid quantity and unit');
      return;
    }
    mutation.mutate({ date, challanNumber, items: formattedItems, notes });
  };

  return (
    <Modal open={open} onClose={onClose} title="Record Goods Supplied" maxWidth="max-w-3xl">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          <Input
            label="Invoice / Challan Number"
            placeholder="e.g. CH-2026-001"
            value={challanNumber}
            onChange={(e) => setChallanNumber(e.target.value)}
          />
        </div>

        <div className="border border-[#d4d4d0] rounded-sm p-3 bg-[#fafaf8]">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-semibold">Goods Items</h4>
            <Button size="sm" variant="secondary" onClick={addItem}>
              <Plus className="w-3.5 h-3.5" />
              <span>Add Item</span>
            </Button>
          </div>
          <div className="flex flex-col gap-2">
            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-12 sm:col-span-4">
                  <Input
                    label={idx === 0 ? 'Item Name' : undefined}
                    placeholder="Item description"
                    required
                    value={item.itemName}
                    onChange={(e) => updateItem(idx, 'itemName', e.target.value)}
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <Input
                    label={idx === 0 ? 'Qty' : undefined}
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <Input
                    label={idx === 0 ? 'Unit' : undefined}
                    placeholder="kg/pcs"
                    required
                    value={item.unit}
                    onChange={(e) => updateItem(idx, 'unit', e.target.value)}
                  />
                </div>
                <div className="col-span-4 sm:col-span-3">
                  <Input
                    label={idx === 0 ? 'Rate (INR)' : undefined}
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={item.rate}
                    onChange={(e) => updateItem(idx, 'rate', e.target.value)}
                  />
                </div>
                <div className="col-span-12 sm:col-span-1 flex justify-end">
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="p-2 text-[#8b1e1e] hover:bg-[#fbeaea] rounded-sm cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="text-right font-bold text-sm mt-3 pt-2 border-t border-[#e6e6e2] tabular-nums">
            Total Supply Amount: {formatINR(totalPaise)}
          </div>
        </div>

        <Input label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />

        <div className="flex justify-end gap-2 pt-2 border-t border-[#e6e6e2]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Save Goods Supply'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function RecordPartyPaymentModal({ open, onClose, partyId }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(getTodayIST());
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('CASH');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  const mutation = useMutation({
    mutationFn: (payload) => partyApi.recordPayment(partyId, payload),
    onSuccess: () => {
      toast.success('Payment received recorded');
      queryClient.invalidateQueries({ queryKey: ['party-ledger', partyId] });
      queryClient.invalidateQueries({ queryKey: ['parties'] });
      setAmount('');
      setReference('');
      setNotes('');
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const amountPaise = rupeesToPaise(amount);
    if (amountPaise <= 0) {
      toast.error('Amount must be greater than 0');
      return;
    }
    mutation.mutate({ date, amountPaise, method, reference, notes });
  };

  return (
    <Modal open={open} onClose={onClose} title="Record Payment Received">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Input label="Date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        <Input
          label="Amount Received (INR)"
          type="number"
          step="0.01"
          min="1"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Select
          label="Method"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          options={[
            { value: 'CASH', label: 'Cash' },
            { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
            { value: 'UPI', label: 'UPI' },
            { value: 'CHEQUE', label: 'Cheque' },
            { value: 'OTHER', label: 'Other' },
          ]}
        />
        <Input label="Reference" value={reference} onChange={(e) => setReference(e.target.value)} />
        <Input label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="flex justify-end gap-2 pt-2 border-t border-[#e6e6e2]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Save Payment'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function PartyDetailPage() {
  const { id } = useParams();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [supplyOpen, setSupplyOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['party-ledger', id, { from, to }],
    queryFn: () => partyApi.getLedger(id, { from: from || undefined, to: to || undefined }),
  });

  if (isLoading) return <Spinner label="Loading party ledger..." />;
  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  const { party, transactions, monthlySummary } = data;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/parties"
            className="inline-flex items-center gap-1 text-sm text-[#1f3a5f] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Parties</span>
          </Link>
          <h1 className="text-xl font-bold text-[#1a1a1a]">{party.name}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setSupplyOpen(true)}>
            + Goods Supplied
          </Button>
          <Button onClick={() => setPaymentOpen(true)}>+ Payment Received</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Opening Balance</p>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
            {formatINR(party.openingBalancePaise)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Total Goods Supplied</p>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
            {formatINR(party.totalSuppliedPaise)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Total Payments Received</p>
          <p className="text-2xl font-bold text-[#047857] tabular-nums mt-1">
            {formatINR(party.totalPaidPaise)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Outstanding Balance</p>
          <p className="text-2xl font-bold text-[#B91C1C] tabular-nums mt-1">
            {formatINR(party.outstandingBalancePaise)}
          </p>
        </div>
      </div>

      <Card title="Party Ledger & Transaction Timeline">
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <div className="w-44">
            <Input label="From Date" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="w-44">
            <Input label="To Date" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          {(from || to) && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setFrom('');
                setTo('');
              }}
            >
              Clear Filter
            </Button>
          )}
        </div>

        {transactions.length === 0 ? (
          <p className="text-sm text-[#555555] py-4">No transactions found for the selected filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#f2f2ef] border-b border-[#d4d4d0]">
                  <th className="px-3 py-2 text-left">Date</th>
                  <th className="px-3 py-2 text-left">Type</th>
                  <th className="px-3 py-2 text-left">Ref / Details</th>
                  <th className="px-3 py-2 text-right">Supplied (Debit)</th>
                  <th className="px-3 py-2 text-right">Received (Credit)</th>
                  <th className="px-3 py-2 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {transactions.map((t) => (
                  <tr key={t._id} className="border-b border-[#e6e6e2] last:border-b-0">
                    <td className="px-3 py-2 whitespace-nowrap">{formatDateIST(t.date)}</td>
                    <td className="px-3 py-2">
                      <Badge tone={t.type === 'SUPPLY' ? 'info' : 'success'}>
                        {t.type === 'SUPPLY' ? 'Goods Supplied' : 'Payment'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium">{t.reference}</div>
                      {t.items && (
                        <div className="text-xs text-[#555555]">
                          {t.items
                            .map((i) => `${i.itemName} (${i.quantity} ${i.unit} × ${formatINR(i.ratePaise)})`)
                            .join(', ')}
                        </div>
                      )}
                      {t.notes && <div className="text-xs text-[#555555]">{t.notes}</div>}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {t.debitPaise > 0 ? formatINR(t.debitPaise) : '-'}
                    </td>
                    <td className="px-3 py-2 text-right text-[#1b5e20]">
                      {t.creditPaise > 0 ? formatINR(t.creditPaise) : '-'}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">
                      {formatINR(t.runningBalancePaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {monthlySummary.length > 0 && (
        <Card title="Monthly Summary">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#f2f2ef] border-b border-[#d4d4d0]">
                  <th className="px-3 py-2 text-left">Month</th>
                  <th className="px-3 py-2 text-right">Goods Supplied</th>
                  <th className="px-3 py-2 text-right">Payments Received</th>
                  <th className="px-3 py-2 text-right">Net Change</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {monthlySummary.map((m) => (
                  <tr key={m.month} className="border-b border-[#e6e6e2] last:border-b-0">
                    <td className="px-3 py-2">{formatMonthLabel(m.month)}</td>
                    <td className="px-3 py-2 text-right">{formatINR(m.suppliedPaise)}</td>
                    <td className="px-3 py-2 text-right text-[#1b5e20]">{formatINR(m.paidPaise)}</td>
                    <td className="px-3 py-2 text-right font-medium">{formatINR(m.netChangePaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <RecordSupplyModal open={supplyOpen} onClose={() => setSupplyOpen(false)} partyId={id} />
      <RecordPartyPaymentModal open={paymentOpen} onClose={() => setPaymentOpen(false)} partyId={id} />
    </div>
  );
}
