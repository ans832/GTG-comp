import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { holidayApi } from '../../api/holiday.api';
import { getErrorMessage } from '../../api/client';
import { formatDateIST, getTodayIST } from '../../utils/date';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Table from '../../components/ui/Table';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

const holidaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date is required'),
  name: z.string().trim().min(1, 'Holiday name is required').max(120),
  isPaid: z.boolean().default(true),
  notes: z.string().trim().max(500).optional().default(''),
});

function HolidayModal({ open, onClose, editingHoliday }) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(editingHoliday);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(holidaySchema),
    values: editingHoliday
      ? {
          date: editingHoliday.date,
          name: editingHoliday.name,
          isPaid: Boolean(editingHoliday.isPaid),
          notes: editingHoliday.notes || '',
        }
      : {
          date: getTodayIST(),
          name: '',
          isPaid: true,
          notes: '',
        },
  });

  const mutation = useMutation({
    mutationFn: (payload) =>
      isEdit ? holidayApi.update(editingHoliday._id, payload) : holidayApi.create(payload),
    onSuccess: () => {
      toast.success(isEdit ? 'Holiday updated' : 'Holiday added');
      queryClient.invalidateQueries({ queryKey: ['holidays'] });
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Holiday' : 'Add Holiday'}>
      <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="flex flex-col gap-3">
        <Input
          label="Date"
          type="date"
          required
          error={errors.date?.message}
          {...register('date')}
        />
        <Input
          label="Holiday Name"
          required
          placeholder="e.g. Diwali, Independence Day"
          error={errors.name?.message}
          {...register('name')}
        />
        <label className="flex items-center gap-2 text-sm text-[#1a1a1a] cursor-pointer">
          <input type="checkbox" {...register('isPaid')} />
          <span>Paid Holiday (counts as paid time for all workers)</span>
        </label>
        <Input
          label="Notes"
          placeholder="Optional notes"
          error={errors.notes?.message}
          {...register('notes')}
        />
        <div className="flex justify-end gap-2 pt-2 border-t border-[#e6e6e2]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Holiday'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function HolidaysPage() {
  const queryClient = useQueryClient();
  const [year, setYear] = useState(getTodayIST().slice(0, 4));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState(null);

  const { data: holidays, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['holidays', { year }],
    queryFn: () => holidayApi.list({ year }),
  });

  const deleteMutation = useMutation({
    mutationFn: holidayApi.remove,
    onSuccess: () => {
      toast.success('Holiday deleted');
      queryClient.invalidateQueries({ queryKey: ['holidays'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const columns = [
    { key: 'date', header: 'Date', render: (h) => formatDateIST(h.date) },
    { key: 'name', header: 'Holiday Name' },
    {
      key: 'isPaid',
      header: 'Status',
      render: (h) => (
        <Badge tone={h.isPaid ? 'success' : 'warning'}>
          {h.isPaid ? 'Paid Holiday' : 'Unpaid Holiday'}
        </Badge>
      ),
    },
    { key: 'notes', header: 'Notes', render: (h) => h.notes || '-' },
    {
      key: 'actions',
      header: 'Actions',
      render: (h) => (
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEditingHoliday(h);
              setModalOpen(true);
            }}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(h._id)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-xl px-6 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">Holidays</h1>
          <p className="text-sm sm:text-[15px] text-[#64748B] mt-1">
            Declare paid or unpaid holidays. Every Monday is automatically a paid weekly off.
          </p>
        </div>
        <Button
          size="lg"
          onClick={() => {
            setEditingHoliday(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add Holiday</span>
        </Button>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 flex items-end gap-4">
        <div className="w-40">
          <Input
            label="Year"
            type="number"
            min="2020"
            max="2099"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <Spinner label="Loading holidays..." />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={refetch} />
      ) : (
        <Table columns={columns} data={holidays || []} emptyMessage="No holidays declared for this year." />
      )}

      <HolidayModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingHoliday(null);
        }}
        editingHoliday={editingHoliday}
      />
    </div>
  );
}
