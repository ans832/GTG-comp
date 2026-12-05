import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Plus, Search } from 'lucide-react';
import { workerApi } from '../../api/worker.api';
import { getErrorMessage } from '../../api/client';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../utils/format';
import { getTodayIST, formatDateIST } from '../../utils/date';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Table from '../../components/ui/Table';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

const workerFormSchema = z.object({
  employeeCode: z.string().trim().min(1, 'Employee code is required').max(30),
  name: z.string().trim().min(1, 'Name is required').max(120),
  phone: z.string().trim().min(5, 'Phone is required').max(20),
  address: z.string().trim().max(500).optional().default(''),
  joiningDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  username: z.string().trim().min(3, 'Min 3 characters').max(60),
  password: z.string().optional().default(''),
  monthlyBaseSalary: z.coerce.number().min(0, 'Cannot be negative'),
  salaryType: z.enum(['FIXED_MONTHLY', 'ATTENDANCE_BASED']),
  standardDailyHours: z.coerce.number().min(1).max(24),
  defaultCheckIn: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm').default('09:00'),
  defaultCheckOut: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm').default('19:00'),
  overtimeHourlyRate: z.coerce.number().min(0),
  mondayHourlyRate: z.coerce.number().min(0),
  holidayHourlyRate: z.coerce.number().min(0),
  countMondayWorkAsOvertime: z.boolean().default(false),
  bankName: z.string().trim().optional().default(''),
  accountNumber: z.string().trim().optional().default(''),
  ifscCode: z.string().trim().optional().default(''),
  upiId: z.string().trim().optional().default(''),
  preferredMode: z.enum(['CASH', 'BANK_TRANSFER', 'UPI', 'CHEQUE', 'OTHER']),
});

function WorkerFormModal({ open, onClose, editingWorker }) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(editingWorker);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(workerFormSchema),
    values: editingWorker
      ? {
          employeeCode: editingWorker.employeeCode,
          name: editingWorker.name,
          phone: editingWorker.phone,
          address: editingWorker.address || '',
          joiningDate: editingWorker.joiningDate,
          username: editingWorker.username,
          password: '',
          monthlyBaseSalary: paiseToRupees(editingWorker.monthlyBaseSalaryPaise),
          salaryType: editingWorker.salaryType,
          standardDailyHours: editingWorker.standardDailyHours,
          defaultCheckIn: editingWorker.defaultCheckIn || '09:00',
          defaultCheckOut: editingWorker.defaultCheckOut || '19:00',
          overtimeHourlyRate: paiseToRupees(editingWorker.overtimeHourlyRatePaise),
          mondayHourlyRate: paiseToRupees(editingWorker.mondayHourlyRatePaise),
          holidayHourlyRate: paiseToRupees(editingWorker.holidayHourlyRatePaise),
          countMondayWorkAsOvertime: Boolean(editingWorker.countMondayWorkAsOvertime),
          bankName: editingWorker.paymentDetails?.bankName || '',
          accountNumber: editingWorker.paymentDetails?.accountNumber || '',
          ifscCode: editingWorker.paymentDetails?.ifscCode || '',
          upiId: editingWorker.paymentDetails?.upiId || '',
          preferredMode: editingWorker.paymentDetails?.preferredMode || 'CASH',
        }
      : {
          employeeCode: '',
          name: '',
          phone: '',
          address: '',
          joiningDate: getTodayIST(),
          username: '',
          password: '',
          monthlyBaseSalary: 0,
          salaryType: 'FIXED_MONTHLY',
          standardDailyHours: 10,
          defaultCheckIn: '09:00',
          defaultCheckOut: '19:00',
          overtimeHourlyRate: 0,
          mondayHourlyRate: 0,
          holidayHourlyRate: 0,
          countMondayWorkAsOvertime: false,
          bankName: '',
          accountNumber: '',
          ifscCode: '',
          upiId: '',
          preferredMode: 'CASH',
        },
  });

  const mutation = useMutation({
    mutationFn: (payload) =>
      isEdit ? workerApi.update(editingWorker._id, payload) : workerApi.create(payload),
    onSuccess: () => {
      toast.success(isEdit ? 'Worker updated' : 'Worker created');
      queryClient.invalidateQueries({ queryKey: ['workers'] });
      onClose();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  const onSubmit = (values) => {
    if (!isEdit && (!values.password || values.password.length < 6)) {
      setError('password', { message: 'Password must be at least 6 characters' });
      return;
    }

    const payload = {
      employeeCode: values.employeeCode,
      name: values.name,
      phone: values.phone,
      address: values.address,
      joiningDate: values.joiningDate,
      username: values.username,
      monthlyBaseSalaryPaise: rupeesToPaise(values.monthlyBaseSalary),
      salaryType: values.salaryType,
      standardDailyHours: Number(values.standardDailyHours),
      defaultCheckIn: values.defaultCheckIn || '09:00',
      defaultCheckOut: values.defaultCheckOut || '19:00',
      overtimeHourlyRatePaise: rupeesToPaise(values.overtimeHourlyRate),
      mondayHourlyRatePaise: rupeesToPaise(values.mondayHourlyRate),
      holidayHourlyRatePaise: rupeesToPaise(values.holidayHourlyRate),
      countMondayWorkAsOvertime: Boolean(values.countMondayWorkAsOvertime),
      paymentDetails: {
        bankName: values.bankName,
        accountNumber: values.accountNumber,
        ifscCode: values.ifscCode,
        upiId: values.upiId,
        preferredMode: values.preferredMode,
      },
    };

    if (!isEdit) {
      payload.password = values.password;
    }

    mutation.mutate(payload);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Worker: ${editingWorker.name}` : 'Add New Worker'}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Employee Code"
            required
            placeholder="e.g. EMP001"
            error={errors.employeeCode?.message}
            {...register('employeeCode')}
          />
          <Input
            label="Full Name"
            required
            placeholder="Worker full name"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Phone"
            required
            placeholder="10-digit phone"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="Joining Date"
            type="date"
            required
            error={errors.joiningDate?.message}
            {...register('joiningDate')}
          />
          <Input
            label="Username (Login)"
            required
            placeholder="worker.username"
            error={errors.username?.message}
            {...register('username')}
          />
          {!isEdit && (
            <Input
              label="Password"
              type="password"
              required
              placeholder="Minimum 6 characters"
              error={errors.password?.message}
              {...register('password')}
            />
          )}
        </div>

        <Input
          label="Address"
          placeholder="Residential address"
          error={errors.address?.message}
          {...register('address')}
        />

        <div className="border-t border-[#e6e6e2] pt-3">
          <h4 className="text-sm font-semibold text-[#1a1a1a] mb-2">Salary & Rate Configuration</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Salary Type"
              required
              error={errors.salaryType?.message}
              options={[
                { value: 'FIXED_MONTHLY', label: 'Fixed Monthly Salary' },
                { value: 'ATTENDANCE_BASED', label: 'Attendance-Based Salary' },
              ]}
              {...register('salaryType')}
            />
            <Input
              label="Monthly Base Salary (INR)"
              type="number"
              step="0.01"
              required
              error={errors.monthlyBaseSalary?.message}
              {...register('monthlyBaseSalary')}
            />
            <Input
              label="Standard Daily Hours"
              type="number"
              step="0.5"
              required
              error={errors.standardDailyHours?.message}
              {...register('standardDailyHours')}
            />
            <Input
              label="Default Check-In"
              type="time"
              required
              error={errors.defaultCheckIn?.message}
              {...register('defaultCheckIn')}
            />
            <Input
              label="Default Check-Out"
              type="time"
              required
              error={errors.defaultCheckOut?.message}
              {...register('defaultCheckOut')}
            />
            <Input
              label="Overtime Hourly Rate (INR)"
              type="number"
              step="0.01"
              error={errors.overtimeHourlyRate?.message}
              {...register('overtimeHourlyRate')}
            />
            <Input
              label="Monday Working Hourly Rate (INR)"
              type="number"
              step="0.01"
              error={errors.mondayHourlyRate?.message}
              {...register('mondayHourlyRate')}
            />
            <Input
              label="Holiday Working Hourly Rate (INR)"
              type="number"
              step="0.01"
              error={errors.holidayHourlyRate?.message}
              {...register('holidayHourlyRate')}
            />
          </div>
          <label className="flex items-center gap-2 mt-3 text-sm text-[#1a1a1a] cursor-pointer">
            <input type="checkbox" {...register('countMondayWorkAsOvertime')} />
            <span>Also count Monday working hours toward ordinary overtime</span>
          </label>
        </div>

        <div className="border-t border-[#e6e6e2] pt-3">
          <h4 className="text-sm font-semibold text-[#1a1a1a] mb-2">Payment Details</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Preferred Payment Mode"
              options={[
                { value: 'CASH', label: 'Cash' },
                { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
                { value: 'UPI', label: 'UPI' },
                { value: 'CHEQUE', label: 'Cheque' },
                { value: 'OTHER', label: 'Other' },
              ]}
              {...register('preferredMode')}
            />
            <Input label="UPI ID" placeholder="name@bank" {...register('upiId')} />
            <Input label="Bank Name" {...register('bankName')} />
            <Input label="Account Number" {...register('accountNumber')} />
            <Input label="IFSC Code" {...register('ifscCode')} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#e6e6e2]">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Worker'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ResetPasswordModal({ worker, onClose }) {
  const [newPassword, setNewPassword] = useState('');
  const mutation = useMutation({
    mutationFn: () => workerApi.resetPassword(worker._id, newPassword),
    onSuccess: () => {
      toast.success(`Password reset for ${worker.name}`);
      setNewPassword('');
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    mutation.mutate();
  };

  return (
    <Modal open={Boolean(worker)} onClose={onClose} title={`Reset Password: ${worker?.name || ''}`}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="New Password"
          type="password"
          required
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Minimum 6 characters"
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Updating...' : 'Reset Password'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function WorkersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [formOpen, setFormOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState(null);
  const [passwordWorker, setPasswordWorker] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['workers', { search, status }],
    queryFn: () => workerApi.list({ search, status, limit: 100 }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }) => workerApi.toggleStatus(id, { isActive }),
    onSuccess: (updated) => {
      toast.success(updated.isActive ? 'Worker reactivated' : 'Worker deactivated');
      queryClient.invalidateQueries({ queryKey: ['workers'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const columns = [
    {
      key: 'employeeCode',
      header: 'Code',
      render: (w) => <span className="font-mono text-xs font-medium text-[#475569] tabular-nums">{w.employeeCode}</span>,
    },
    {
      key: 'name',
      header: 'Name',
      render: (w) => (
        <Link to={`/admin/workers/${w._id}`} className="text-[#1E3A8A] font-semibold hover:underline">
          {w.name}
        </Link>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (w) => <span className="tabular-nums text-[#475569]">{w.phone}</span>,
    },
    {
      key: 'joiningDate',
      header: 'Joined',
      render: (w) => <span className="tabular-nums text-[#475569]">{formatDateIST(w.joiningDate)}</span>,
    },
    {
      key: 'salaryType',
      header: 'Salary Type',
      render: (w) => (
        <span className="text-[#334155]">
          {w.salaryType === 'FIXED_MONTHLY' ? 'Fixed Monthly' : 'Attendance-Based'}
        </span>
      ),
    },
    {
      key: 'monthlyBaseSalaryPaise',
      header: 'Base Salary',
      align: 'right',
      render: (w) => <span className="font-semibold text-[#0F172A]">{formatINR(w.monthlyBaseSalaryPaise)}</span>,
    },
    {
      key: 'overtimeHourlyRatePaise',
      header: 'OT / hr',
      align: 'right',
      render: (w) => <span className="text-[#475569]">{formatINR(w.overtimeHourlyRatePaise)}</span>,
    },
    {
      key: 'mondayHourlyRatePaise',
      header: 'Monday / hr',
      align: 'right',
      render: (w) => <span className="text-[#475569]">{formatINR(w.mondayHourlyRatePaise)}</span>,
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (w) => (
        <Badge tone={w.isActive ? 'success' : 'neutral'}>
          {w.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (w) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEditingWorker(w);
              setFormOpen(true);
            }}
          >
            Edit
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPasswordWorker(w)}>
            Password
          </Button>
          <Button
            size="sm"
            variant={w.isActive ? 'danger' : 'secondary'}
            disabled={statusMutation.isPending}
            onClick={() => statusMutation.mutate({ id: w._id, isActive: !w.isActive })}
          >
            {w.isActive ? 'Deactivate' : 'Reactivate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-xl px-6 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">Workers</h1>
          <p className="text-sm sm:text-[15px] text-[#64748B] mt-1">
            Manage worker profiles, salary rates, and login credentials
          </p>
        </div>
        <Button
          size="lg"
          onClick={() => {
            setEditingWorker(null);
            setFormOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add Worker</span>
        </Button>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[240px]">
          <label className="text-xs font-medium text-[#334155] block mb-1.5">Search</label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, code, phone, or username"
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
              { value: 'active', label: 'Active Workers' },
              { value: 'inactive', label: 'Inactive Workers' },
              { value: 'all', label: 'All Workers' },
            ]}
          />
        </div>
      </div>

      {isLoading ? (
        <Spinner label="Loading workers..." />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={refetch} />
      ) : (
        <Table
          columns={columns}
          data={data?.workers || []}
          emptyMessage="No workers found matching the current filter."
        />
      )}

      <WorkerFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingWorker(null);
        }}
        editingWorker={editingWorker}
      />

      <ResetPasswordModal worker={passwordWorker} onClose={() => setPasswordWorker(null)} />
    </div>
  );
}
