import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { workerApi } from '../../api/worker.api';
import { getErrorMessage } from '../../api/client';
import { formatINR } from '../../utils/format';
import { formatDateIST } from '../../utils/date';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

export default function WorkerDetailPage() {
  const { id } = useParams();
  const { data: worker, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['workers', id],
    queryFn: () => workerApi.getById(id),
  });

  if (isLoading) return <Spinner label="Loading worker details..." />;
  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/workers"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A8A] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Workers</span>
          </Link>
        </div>
        <Badge tone={worker.isActive ? 'success' : 'neutral'}>
          {worker.isActive ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      <Card title={`${worker.name} (${worker.employeeCode})`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-[#555555]">Username</p>
            <p className="font-medium">{worker.username}</p>
          </div>
          <div>
            <p className="text-[#555555]">Phone</p>
            <p className="font-medium">{worker.phone}</p>
          </div>
          <div>
            <p className="text-[#555555]">Joining Date</p>
            <p className="font-medium">{formatDateIST(worker.joiningDate)}</p>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <p className="text-[#555555]">Address</p>
            <p className="font-medium">{worker.address || '-'}</p>
          </div>
        </div>
      </Card>

      <Card title="Salary & Rate Configuration">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm tabular-nums">
          <div>
            <p className="text-[#555555]">Salary Type</p>
            <p className="font-medium">
              {worker.salaryType === 'FIXED_MONTHLY' ? 'Fixed Monthly' : 'Attendance-Based'}
            </p>
          </div>
          <div>
            <p className="text-[#555555]">Monthly Base Salary</p>
            <p className="font-semibold">{formatINR(worker.monthlyBaseSalaryPaise)}</p>
          </div>
          <div>
            <p className="text-[#555555]">Standard Daily Hours</p>
            <p className="font-medium">{worker.standardDailyHours} hrs</p>
          </div>
          <div>
            <p className="text-[#555555]">Overtime Hourly Rate</p>
            <p className="font-medium">{formatINR(worker.overtimeHourlyRatePaise)}</p>
          </div>
          <div>
            <p className="text-[#555555]">Monday Working Hourly Rate</p>
            <p className="font-medium">{formatINR(worker.mondayHourlyRatePaise)}</p>
          </div>
          <div>
            <p className="text-[#555555]">Holiday Working Hourly Rate</p>
            <p className="font-medium">{formatINR(worker.holidayHourlyRatePaise)}</p>
          </div>
        </div>
      </Card>

      <Card title="Payment Details">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-[#555555]">Preferred Mode</p>
            <p className="font-medium">{worker.paymentDetails?.preferredMode || 'CASH'}</p>
          </div>
          <div>
            <p className="text-[#555555]">Bank Name</p>
            <p className="font-medium">{worker.paymentDetails?.bankName || '-'}</p>
          </div>
          <div>
            <p className="text-[#555555]">Account Number</p>
            <p className="font-medium">{worker.paymentDetails?.accountNumber || '-'}</p>
          </div>
          <div>
            <p className="text-[#555555]">IFSC Code</p>
            <p className="font-medium">{worker.paymentDetails?.ifscCode || '-'}</p>
          </div>
          <div>
            <p className="text-[#555555]">UPI ID</p>
            <p className="font-medium">{worker.paymentDetails?.upiId || '-'}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
