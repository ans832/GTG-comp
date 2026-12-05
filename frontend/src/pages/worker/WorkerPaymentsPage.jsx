import { useQuery } from '@tanstack/react-query';
import { advanceApi } from '../../api/advance.api';
import { paymentApi } from '../../api/payment.api';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import { formatINR } from '../../utils/format';
import { formatDateIST } from '../../utils/date';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

export default function WorkerPaymentsPage() {
  const { user } = useAuth();

  const advancesQuery = useQuery({
    queryKey: ['advances', 'worker', user?.id],
    queryFn: () => advanceApi.list({ workerId: user.id }),
    enabled: Boolean(user?.id),
  });

  const paymentsQuery = useQuery({
    queryKey: ['salary-payments', 'worker', user?.id],
    queryFn: () => paymentApi.list({ workerId: user.id }),
    enabled: Boolean(user?.id),
  });

  if (advancesQuery.isLoading || paymentsQuery.isLoading) {
    return <Spinner label="Loading advances and payment history..." />;
  }

  if (advancesQuery.isError) {
    return <ErrorState message={getErrorMessage(advancesQuery.error)} onRetry={advancesQuery.refetch} />;
  }
  if (paymentsQuery.isError) {
    return <ErrorState message={getErrorMessage(paymentsQuery.error)} onRetry={paymentsQuery.refetch} />;
  }

  const advances = advancesQuery.data?.advances || [];
  const advSummary = advancesQuery.data?.summary;
  const payments = paymentsQuery.data || [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-bold text-[#1a1a1a]">My Advances & Salary Payments</h1>

      {advSummary && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white border border-[#d4d4d0] rounded-sm p-3">
            <p className="text-xs text-[#555555]">Total Advances Taken</p>
            <p className="text-lg font-bold tabular-nums">{formatINR(advSummary.totalGivenPaise)}</p>
          </div>
          <div className="bg-white border border-[#d4d4d0] rounded-sm p-3">
            <p className="text-xs text-[#555555]">Remaining Advance Balance</p>
            <p className="text-lg font-bold text-[#8b1e1e] tabular-nums">
              {formatINR(advSummary.totalRemainingPaise)}
            </p>
          </div>
        </div>
      )}

      <Card title="Salary Payments Received">
        {payments.length === 0 ? (
          <p className="text-sm text-[#555555]">No salary payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#f2f2ef] border-b border-[#d4d4d0]">
                  <th className="px-2.5 py-1.5 text-left">Date</th>
                  <th className="px-2.5 py-1.5 text-left">Month</th>
                  <th className="px-2.5 py-1.5 text-left">Method</th>
                  <th className="px-2.5 py-1.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {payments.map((p) => (
                  <tr key={p._id} className="border-b border-[#e6e6e2] last:border-b-0">
                    <td className="px-2.5 py-1.5">{formatDateIST(p.date)}</td>
                    <td className="px-2.5 py-1.5">{p.month}</td>
                    <td className="px-2.5 py-1.5">{p.method}</td>
                    <td className="px-2.5 py-1.5 text-right font-semibold">
                      {formatINR(p.amountPaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Advance History">
        {advances.length === 0 ? (
          <p className="text-sm text-[#555555]">No advances recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#f2f2ef] border-b border-[#d4d4d0]">
                  <th className="px-2.5 py-1.5 text-left">Date</th>
                  <th className="px-2.5 py-1.5 text-right">Amount</th>
                  <th className="px-2.5 py-1.5 text-right">Remaining</th>
                  <th className="px-2.5 py-1.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {advances.map((a) => (
                  <tr key={a._id} className="border-b border-[#e6e6e2] last:border-b-0">
                    <td className="px-2.5 py-1.5">{formatDateIST(a.date)}</td>
                    <td className="px-2.5 py-1.5 text-right">{formatINR(a.amountPaise)}</td>
                    <td className="px-2.5 py-1.5 text-right">{formatINR(a.remainingPaise)}</td>
                    <td className="px-2.5 py-1.5">
                      <Badge tone={a.status === 'DEDUCTED' ? 'success' : 'warning'}>
                        {a.status.replace('_', ' ')}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
