import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Plus, Search } from 'lucide-react';
import { partyApi } from '../../api/party.api';
import { getErrorMessage } from '../../api/client';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../utils/format';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Table from '../../components/ui/Table';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

const partyFormSchema = z.object({
  name: z.string().trim().min(1, 'Party name is required').max(160),
  contactPerson: z.string().trim().max(120).optional().default(''),
  phone: z.string().trim().max(20).optional().default(''),
  address: z.string().trim().max(500).optional().default(''),
  openingBalance: z.coerce.number().default(0),
  notes: z.string().trim().max(500).optional().default(''),
});

function PartyFormModal({ open, onClose, editingParty }) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(editingParty);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(partyFormSchema),
    values: editingParty
      ? {
          name: editingParty.name,
          contactPerson: editingParty.contactPerson || '',
          phone: editingParty.phone || '',
          address: editingParty.address || '',
          openingBalance: paiseToRupees(editingParty.openingBalancePaise),
          notes: editingParty.notes || '',
        }
      : {
          name: '',
          contactPerson: '',
          phone: '',
          address: '',
          openingBalance: 0,
          notes: '',
        },
  });

  const mutation = useMutation({
    mutationFn: (payload) =>
      isEdit ? partyApi.update(editingParty._id, payload) : partyApi.create(payload),
    onSuccess: () => {
      toast.success(isEdit ? 'Party updated' : 'Party created');
      queryClient.invalidateQueries({ queryKey: ['parties'] });
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const onSubmit = (vals) => {
    mutation.mutate({
      name: vals.name,
      contactPerson: vals.contactPerson,
      phone: vals.phone,
      address: vals.address,
      openingBalancePaise: rupeesToPaise(vals.openingBalance),
      notes: vals.notes,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? `Edit Party: ${editingParty.name}` : 'Add Business Party'}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
        <Input
          label="Party Name"
          required
          error={errors.name?.message}
          {...register('name')}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Contact Person" {...register('contactPerson')} />
          <Input label="Phone" {...register('phone')} />
        </div>
        <Input label="Address" {...register('address')} />
        <Input
          label="Opening Balance (INR)"
          type="number"
          step="0.01"
          error={errors.openingBalance?.message}
          {...register('openingBalance')}
        />
        <Input label="Notes" {...register('notes')} />
        <div className="flex justify-end gap-2 pt-2 border-t border-[#e6e6e2]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Party'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function PartiesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingParty, setEditingParty] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['parties', { search, status }],
    queryFn: () => partyApi.list({ search, status }),
  });

  const columns = [
    {
      key: 'name',
      header: 'Party Name',
      render: (p) => (
        <Link to={`/admin/parties/${p._id}`} className="text-[#1f3a5f] font-semibold hover:underline">
          {p.name}
        </Link>
      ),
    },
    { key: 'contactPerson', header: 'Contact Person', render: (p) => p.contactPerson || '-' },
    { key: 'phone', header: 'Phone', render: (p) => p.phone || '-' },
    {
      key: 'openingBalancePaise',
      header: 'Opening',
      align: 'right',
      render: (p) => formatINR(p.openingBalancePaise),
    },
    {
      key: 'totalSuppliedPaise',
      header: 'Goods Supplied',
      align: 'right',
      render: (p) => formatINR(p.totalSuppliedPaise),
    },
    {
      key: 'totalPaidPaise',
      header: 'Payments Received',
      align: 'right',
      render: (p) => formatINR(p.totalPaidPaise),
    },
    {
      key: 'outstandingBalancePaise',
      header: 'Outstanding Balance',
      align: 'right',
      render: (p) => (
        <span className={p.outstandingBalancePaise > 0 ? 'font-bold text-[#8b1e1e]' : 'font-bold text-[#1b5e20]'}>
          {formatINR(p.outstandingBalancePaise)}
        </span>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (p) => (
        <Badge tone={p.isActive ? 'success' : 'neutral'}>{p.isActive ? 'Active' : 'Inactive'}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <Link
            to={`/admin/parties/${p._id}`}
            className="px-2.5 py-1 text-xs font-medium border border-[#c8c8c2] rounded-sm bg-white hover:bg-[#f2f2ef]"
          >
            Ledger
          </Link>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEditingParty(p);
              setModalOpen(true);
            }}
          >
            Edit
          </Button>
        </div>
      ),
    },
  ];

  const summary = data?.summary;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-xl px-6 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
            Business Parties &amp; Goods Accounts
          </h1>
          <p className="text-sm sm:text-[15px] text-[#64748B] mt-1">
            Manage party profiles, goods supplied, received payments, and outstanding receivables
          </p>
        </div>
        <Button
          size="lg"
          onClick={() => {
            setEditingParty(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add Party</span>
        </Button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Opening Balances</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
              {formatINR(summary.totalOpeningPaise)}
            </p>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Total Goods Supplied</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
              {formatINR(summary.totalSuppliedPaise)}
            </p>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Total Payments Received</p>
            <p className="text-2xl font-bold text-[#047857] tabular-nums mt-1">
              {formatINR(summary.totalPaidPaise)}
            </p>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">Total Receivables</p>
            <p className="text-2xl font-bold text-[#B91C1C] tabular-nums mt-1">
              {formatINR(summary.totalOutstandingPaise)}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[240px]">
          <label className="text-xs font-medium text-[#334155] block mb-1.5">Search</label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by party name, contact person, or phone"
              className="w-full bg-white border border-[#CBD5E1] rounded-md pl-9 pr-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15 focus:border-[#1E3A8A]"
            />
          </div>
        </div>
        <div className="w-48">
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: 'active', label: 'Active Parties' },
              { value: 'inactive', label: 'Inactive Parties' },
              { value: 'all', label: 'All Parties' },
            ]}
          />
        </div>
      </div>

      {isLoading ? (
        <Spinner label="Loading parties..." />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={refetch} />
      ) : (
        <Table columns={columns} data={data?.parties || []} emptyMessage="No parties found." />
      )}

      <PartyFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingParty(null);
        }}
        editingParty={editingParty}
      />
    </div>
  );
}
