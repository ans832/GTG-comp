import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { reportApi } from '../../api/report.api';
import { getErrorMessage } from '../../api/client';
import { formatINR } from '../../utils/format';
import { formatDateIST, getCurrentMonthIST } from '../../utils/date';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Table from '../../components/ui/Table';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

const REPORT_TYPES = [
  { value: 'attendance', label: 'Monthly Attendance Report', needsMonth: true },
  { value: 'payroll', label: 'Monthly Payroll Report', needsMonth: true },
  { value: 'overtime', label: 'Overtime & Extra Hours Report', needsMonth: true },
  { value: 'advances', label: 'Salary Advances Report', needsMonth: false },
  { value: 'salary-payments', label: 'Salary Payments Report', needsMonth: true },
  { value: 'receivables', label: 'Party Outstanding Receivables Report', needsMonth: false },
  { value: 'goods-supplied', label: 'Goods Supplied Report', needsMonth: true },
];

export default function ReportsPage() {
  const [reportKey, setReportKey] = useState('attendance');
  const [month, setMonth] = useState(getCurrentMonthIST());

  const activeConfig = REPORT_TYPES.find((r) => r.value === reportKey) || REPORT_TYPES[0];
  const params = activeConfig.needsMonth && month ? { month } : {};

  const { data: rows, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['reports', reportKey, params],
    queryFn: () => reportApi.fetchReport(reportKey, params),
  });

  const getColumns = () => {
    switch (reportKey) {
      case 'attendance':
        return [
          { key: 'employeeCode', header: 'Code' },
          { key: 'name', header: 'Worker' },
          {
            key: 'coveredDates',
            header: 'Dates Covered',
            render: (r) =>
              r.coveredFromDate && r.coveredToDate
                ? `${formatDateIST(r.coveredFromDate)} – ${formatDateIST(r.coveredToDate)}`
                : 'Not Started',
          },
          {
            key: 'daysTillNow',
            header: 'Days Covered',
            align: 'right',
            render: (r) => `${r.daysTillNow} / ${r.daysInMonth}`,
          },
          {
            key: 'notMarkedDates',
            header: 'Not Marked Dates',
            render: (r) =>
              r.notMarkedDates?.length ? (
                <span className="text-xs text-[#8b1e1e]">
                  {r.notMarkedDates.map((d) => d.slice(8, 10) + '/' + d.slice(5, 7)).join(', ')} (
                  {r.notMarkedCount})
                </span>
              ) : (
                <span className="text-xs text-[#1b5e20]">None</span>
              ),
          },
          { key: 'presentFullDays', header: 'Present', align: 'right' },
          { key: 'halfDays', header: 'Half Day', align: 'right' },
          { key: 'weeklyOffDays', header: 'Monday Leave', align: 'right' },
          {
            key: 'workedOnMonday',
            header: 'Monday Worked',
            render: (r) => (r.workedOnMonday ? `Yes (${r.mondayHours}h)` : 'No'),
          },
          { key: 'paidLeaveDays', header: 'Paid Leave', align: 'right' },
          { key: 'paidHolidayDays', header: 'Paid Holiday', align: 'right' },
          { key: 'unpaidTotalDays', header: 'Absent / Unpaid', align: 'right' },
          {
            key: 'paidDays',
            header: 'Total Paid Days',
            align: 'right',
            render: (r) => <strong>{r.paidDays}</strong>,
          },
          { key: 'overtimeHours', header: 'OT Hrs', align: 'right' },
          { key: 'totalExtraHours', header: 'Total Extra Hrs', align: 'right' },
          {
            key: 'totalExtraPayPaise',
            header: 'Extra Pay',
            align: 'right',
            render: (r) => formatINR(r.totalExtraPayPaise),
          },
        ];
      case 'payroll':
        return [
          { key: 'employeeCode', header: 'Code' },
          { key: 'workerName', header: 'Worker' },
          { key: 'status', header: 'Status' },
          { key: 'paidDays', header: 'Paid Days', align: 'right' },
          { key: 'grossEarningsPaise', header: 'Gross', align: 'right', render: (r) => formatINR(r.grossEarningsPaise) },
          { key: 'advancesDeductedPaise', header: 'Advances', align: 'right', render: (r) => formatINR(r.advancesDeductedPaise) },
          { key: 'netPayablePaise', header: 'Net Payable', align: 'right', render: (r) => formatINR(r.netPayablePaise) },
          { key: 'totalPaidPaise', header: 'Paid', align: 'right', render: (r) => formatINR(r.totalPaidPaise) },
          { key: 'remainingBalancePaise', header: 'Remaining', align: 'right', render: (r) => formatINR(r.remainingBalancePaise) },
        ];
      case 'overtime':
        return [
          { key: 'date', header: 'Date', render: (r) => formatDateIST(r.date) },
          { key: 'workerName', header: 'Worker' },
          { key: 'overtimeHours', header: 'OT Hrs', align: 'right' },
          { key: 'mondayWorkedHours', header: 'Mon Hrs', align: 'right' },
          { key: 'holidayWorkedHours', header: 'Hol Hrs', align: 'right' },
          { key: 'totalExtraPayPaise', header: 'Extra Pay', align: 'right', render: (r) => formatINR(r.totalExtraPayPaise) },
        ];
      case 'advances':
        return [
          { key: 'date', header: 'Date', render: (r) => formatDateIST(r.date) },
          { key: 'workerName', header: 'Worker' },
          { key: 'amountPaise', header: 'Amount', align: 'right', render: (r) => formatINR(r.amountPaise) },
          { key: 'deductedPaise', header: 'Deducted', align: 'right', render: (r) => formatINR(r.deductedPaise) },
          { key: 'remainingPaise', header: 'Remaining', align: 'right', render: (r) => formatINR(r.remainingPaise) },
          { key: 'status', header: 'Status' },
        ];
      case 'salary-payments':
        return [
          { key: 'date', header: 'Date', render: (r) => formatDateIST(r.date) },
          { key: 'month', header: 'Month' },
          { key: 'workerName', header: 'Worker' },
          { key: 'amountPaise', header: 'Amount', align: 'right', render: (r) => formatINR(r.amountPaise) },
          { key: 'method', header: 'Method' },
          { key: 'reference', header: 'Reference', render: (r) => r.reference || '-' },
        ];
      case 'receivables':
        return [
          { key: 'name', header: 'Party Name' },
          { key: 'phone', header: 'Phone', render: (r) => r.phone || '-' },
          { key: 'openingBalancePaise', header: 'Opening', align: 'right', render: (r) => formatINR(r.openingBalancePaise) },
          { key: 'totalSuppliedPaise', header: 'Supplied', align: 'right', render: (r) => formatINR(r.totalSuppliedPaise) },
          { key: 'totalPaidPaise', header: 'Received', align: 'right', render: (r) => formatINR(r.totalPaidPaise) },
          { key: 'outstandingBalancePaise', header: 'Outstanding', align: 'right', render: (r) => <strong>{formatINR(r.outstandingBalancePaise)}</strong> },
        ];
      case 'goods-supplied':
        return [
          { key: 'date', header: 'Date', render: (r) => formatDateIST(r.date) },
          { key: 'partyName', header: 'Party' },
          { key: 'challanNumber', header: 'Challan No.', render: (r) => r.challanNumber || '-' },
          { key: 'itemsSummary', header: 'Items' },
          { key: 'totalAmountPaise', header: 'Total Amount', align: 'right', render: (r) => formatINR(r.totalAmountPaise) },
        ];
      default:
        return [];
    }
  };

  const attendanceTotals =
    reportKey === 'attendance' && rows?.length
      ? {
          employeeCode: 'TOTAL',
          name: `${rows.length} Workers`,
          coveredDates: '-',
          daysTillNow: '-',
          notMarkedDates: `${rows.reduce((s, r) => s + (r.notMarkedCount || 0), 0)} total unmarked`,
          presentFullDays: rows.reduce((s, r) => s + (r.presentFullDays || 0), 0),
          halfDays: rows.reduce((s, r) => s + (r.halfDays || 0), 0),
          weeklyOffDays: rows.reduce((s, r) => s + (r.weeklyOffDays || 0), 0),
          workedOnMonday: `${rows.filter((r) => r.workedOnMonday).length} worked`,
          paidLeaveDays: rows.reduce((s, r) => s + (r.paidLeaveDays || 0), 0),
          paidHolidayDays: rows.reduce((s, r) => s + (r.paidHolidayDays || 0), 0),
          unpaidTotalDays: rows.reduce((s, r) => s + (r.unpaidTotalDays || 0), 0),
          paidDays: Number(rows.reduce((s, r) => s + (r.paidDays || 0), 0).toFixed(2)),
          overtimeHours: Number(rows.reduce((s, r) => s + (r.overtimeHours || 0), 0).toFixed(2)),
          totalExtraHours: Number(rows.reduce((s, r) => s + (r.totalExtraHours || 0), 0).toFixed(2)),
          totalExtraPayPaise: formatINR(rows.reduce((s, r) => s + (r.totalExtraPayPaise || 0), 0)),
        }
      : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-xl px-6 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">Reports &amp; CSV Export</h1>
          <p className="text-sm sm:text-[15px] text-[#64748B] mt-1">
            Generate operational and financial reports
          </p>
        </div>
        <a
          href={reportApi.getCsvDownloadUrl(reportKey, params)}
          className="inline-flex items-center gap-2 px-5 py-3 text-[15px] font-semibold bg-[#0F172A] text-white rounded-md hover:bg-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-all"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </a>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 flex flex-wrap items-end gap-4">
        <div className="w-72">
          <Select
            label="Report Type"
            value={reportKey}
            onChange={(e) => setReportKey(e.target.value)}
            options={REPORT_TYPES.map((r) => ({ value: r.value, label: r.label }))}
          />
        </div>
        {activeConfig.needsMonth && (
          <div className="w-48">
            <Input
              label="Month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
        )}
      </div>

      {isLoading ? (
        <Spinner label="Generating report..." />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={refetch} />
      ) : (
        <Table
          columns={getColumns()}
          data={rows || []}
          keyField="_id"
          footerRow={attendanceTotals}
          emptyMessage="No records found for this report."
        />
      )}
    </div>
  );
}
