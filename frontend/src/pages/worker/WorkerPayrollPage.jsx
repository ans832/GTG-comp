import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { payrollApi } from '../../api/payroll.api';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import { formatINR } from '../../utils/format';
import { formatMonthLabel } from '../../utils/date';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import SalarySlipPrint from '../../components/print/SalarySlipPrint';

export default function WorkerPayrollPage() {
  const { user } = useAuth();
  const [printTarget, setPrintTarget] = useState(null);

  const { data: payrolls, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['payrolls', 'worker', user?.id],
    queryFn: () => payrollApi.list({ workerId: user.id }),
    enabled: Boolean(user?.id),
  });

  if (isLoading) return <Spinner label="Loading salary statements..." />;
  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-bold text-[#1a1a1a]">My Monthly Salary Statements</h1>

      {!payrolls?.length ? (
        <div className="bg-white border border-[#d4d4d0] rounded-sm p-6 text-center text-sm text-[#555555]">
          No finalized payroll statements yet. Check the Overview tab for your live estimate.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {payrolls.map((p) => (
            <div key={p._id} className="bg-white border border-[#d4d4d0] rounded-sm p-4 text-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-base">{formatMonthLabel(p.month)}</span>
                <div className="flex items-center gap-2">
                  <Badge tone={p.status === 'LOCKED' ? 'success' : 'warning'}>{p.status}</Badge>
                  <Button size="sm" variant="secondary" onClick={() => setPrintTarget(p)}>
                    Salary Slip
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs sm:text-sm tabular-nums">
                <span className="text-[#555555]">Gross Earnings:</span>
                <span className="text-right">{formatINR(p.grossEarningsPaise)}</span>
                <span className="text-[#555555]">Advances & Deductions:</span>
                <span className="text-right text-[#8b1e1e]">
                  -{formatINR(p.advancesDeductedPaise + p.deductionsPaise)}
                </span>
                <span className="text-[#555555] font-medium">Net Payable:</span>
                <span className="text-right font-semibold">{formatINR(p.netPayablePaise)}</span>
                <span className="text-[#555555]">Total Paid:</span>
                <span className="text-right text-[#1b5e20]">{formatINR(p.totalPaidPaise)}</span>
                <span className="font-bold">Remaining Salary:</span>
                <span className="text-right font-bold text-[#8b1e1e]">
                  {formatINR(p.remainingBalancePaise)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <SalarySlipPrint payroll={printTarget} onClose={() => setPrintTarget(null)} />
    </div>
  );
}
