import { formatINR } from '../../utils/format';
import { formatDateIST, formatMonthLabel } from '../../utils/date';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

export default function SalarySlipPrint({ payroll, onClose }) {
  if (!payroll) return null;

  const snap = payroll.rateSnapshot || {};
  const att = payroll.attendanceSummary || {};
  const workerName = snap.workerName || payroll.workerId?.name || '-';
  const employeeCode = snap.employeeCode || payroll.workerId?.employeeCode || '-';

  return (
    <Modal open={Boolean(payroll)} onClose={onClose} title="Salary Slip" maxWidth="max-w-2xl">
      <div className="bg-white p-4 border border-[#d4d4d0] text-sm text-[#1a1a1a]">
        <div className="text-center border-b border-[#1a1a1a] pb-3 mb-4">
          <h2 className="text-lg font-bold uppercase tracking-wide">Business Management System</h2>
          <p className="text-xs text-[#555555]">Monthly Salary Statement — {formatMonthLabel(payroll.month)}</p>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4 text-xs sm:text-sm">
          <div>
            <span className="text-[#555555]">Worker Name: </span>
            <strong>{workerName}</strong>
          </div>
          <div>
            <span className="text-[#555555]">Employee Code: </span>
            <strong>{employeeCode}</strong>
          </div>
          <div>
            <span className="text-[#555555]">Salary Type: </span>
            <span>{snap.salaryType === 'FIXED_MONTHLY' ? 'Fixed Monthly' : 'Attendance-Based'}</span>
          </div>
          <div>
            <span className="text-[#555555]">Period Covered: </span>
            <strong>
              {payroll.coveredFromDate && payroll.coveredToDate
                ? `${formatDateIST(payroll.coveredFromDate)} to ${formatDateIST(payroll.coveredToDate)}`
                : formatMonthLabel(payroll.month)}
            </strong>
          </div>
          <div>
            <span className="text-[#555555]">Status: </span>
            <span className="uppercase font-medium">{payroll.status}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#f8f8f6] border border-[#d4d4d0] p-2.5 mb-4 text-xs tabular-nums">
          <div>Present: <strong>{att.presentFullDays ?? 0}</strong></div>
          <div>Half Days: <strong>{att.halfDays ?? 0}</strong></div>
          <div>Paid Leaves: <strong>{att.paidLeaveDays ?? 0}</strong></div>
          <div>Weekly Offs: <strong>{att.weeklyOffDays ?? 0}</strong></div>
          <div>Paid Holidays: <strong>{att.paidHolidayDays ?? 0}</strong></div>
          <div>Unpaid Days: <strong>{att.unpaidDays ?? 0}</strong></div>
          <div>Overtime Hrs: <strong>{att.overtimeHours ?? 0}</strong></div>
          <div>Monday Hrs: <strong>{att.mondayHours ?? 0}</strong></div>
        </div>

        <table className="w-full border-collapse text-sm mb-4">
          <thead>
            <tr className="bg-[#f2f2ef] border-y border-[#d4d4d0]">
              <th className="py-1.5 px-2 text-left">Component</th>
              <th className="py-1.5 px-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            <tr className="border-b border-[#e6e6e2]">
              <td className="py-1.5 px-2">Monthly Base Salary ({formatINR(payroll.baseSalaryPaise)}) — Earned</td>
              <td className="py-1.5 px-2 text-right">{formatINR(payroll.baseEarnedPaise)}</td>
            </tr>
            <tr className="border-b border-[#e6e6e2]">
              <td className="py-1.5 px-2">Overtime Earnings ({att.overtimeHours ?? 0} hrs)</td>
              <td className="py-1.5 px-2 text-right">{formatINR(payroll.overtimeEarningsPaise)}</td>
            </tr>
            <tr className="border-b border-[#e6e6e2]">
              <td className="py-1.5 px-2">Monday Working Earnings ({att.mondayHours ?? 0} hrs)</td>
              <td className="py-1.5 px-2 text-right">{formatINR(payroll.mondayEarningsPaise)}</td>
            </tr>
            <tr className="border-b border-[#e6e6e2]">
              <td className="py-1.5 px-2">Holiday Working Earnings ({att.holidayHours ?? 0} hrs)</td>
              <td className="py-1.5 px-2 text-right">{formatINR(payroll.holidayEarningsPaise)}</td>
            </tr>
            <tr className="border-b border-[#e6e6e2]">
              <td className="py-1.5 px-2">Bonuses</td>
              <td className="py-1.5 px-2 text-right">{formatINR(payroll.bonusesPaise)}</td>
            </tr>
            <tr className="border-b border-[#d4d4d0] bg-[#fafaf8] font-semibold">
              <td className="py-1.5 px-2">Gross Earnings</td>
              <td className="py-1.5 px-2 text-right">{formatINR(payroll.grossEarningsPaise)}</td>
            </tr>
            {(payroll.previousMonthBalancePaise || 0) !== 0 && (
              <tr className="border-b border-[#e6e6e2]">
                <td className="py-1.5 px-2">
                  Previous Month Balance (
                  {payroll.previousMonthBalancePaise > 0 ? 'Unpaid Due' : 'Extra Paid'})
                </td>
                <td className="py-1.5 px-2 text-right">
                  {payroll.previousMonthBalancePaise > 0
                    ? `+${formatINR(payroll.previousMonthBalancePaise)}`
                    : formatINR(payroll.previousMonthBalancePaise)}
                </td>
              </tr>
            )}
            <tr className="border-b border-[#e6e6e2] text-[#8b1e1e]">
              <td className="py-1.5 px-2">Less: Deductions</td>
              <td className="py-1.5 px-2 text-right">-{formatINR(payroll.deductionsPaise)}</td>
            </tr>
            <tr className="border-b border-[#e6e6e2] text-[#8b1e1e]">
              <td className="py-1.5 px-2">Less: Advances Deducted</td>
              <td className="py-1.5 px-2 text-right">-{formatINR(payroll.advancesDeductedPaise)}</td>
            </tr>
            <tr className="border-b border-[#1a1a1a] bg-[#f2f2ef] font-bold">
              <td className="py-2 px-2">Net Payable Salary</td>
              <td className="py-2 px-2 text-right">{formatINR(payroll.netPayablePaise)}</td>
            </tr>
            <tr className="border-b border-[#e6e6e2]">
              <td className="py-1.5 px-2">Total Paid</td>
              <td className="py-1.5 px-2 text-right">{formatINR(payroll.totalPaidPaise)}</td>
            </tr>
            <tr className="font-bold">
              <td className="py-2 px-2">
                {(payroll.closingBalancePaise ?? payroll.remainingBalancePaise) < 0
                  ? 'Extra Paid (Carried to Next Month)'
                  : 'Remaining Salary Balance'}
              </td>
              <td className="py-2 px-2 text-right">
                {(payroll.closingBalancePaise ?? payroll.remainingBalancePaise) < 0
                  ? formatINR(Math.abs(payroll.closingBalancePaise))
                  : formatINR(payroll.remainingBalancePaise)}
              </td>
            </tr>
          </tbody>
        </table>

        {payroll.notes && (
          <p className="text-xs text-[#555555]">
            <strong>Notes:</strong> {payroll.notes}
          </p>
        )}
      </div>

      <div className="no-print flex justify-end gap-2 mt-4">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button onClick={() => window.print()}>Print Salary Slip</Button>
      </div>
    </Modal>
  );
}
