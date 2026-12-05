const Worker = require('../models/Worker');
const Attendance = require('../models/Attendance');
const Holiday = require('../models/Holiday');
const Payroll = require('../models/Payroll');
const SalaryAdvance = require('../models/SalaryAdvance');
const SalaryPayment = require('../models/SalaryPayment');
const Party = require('../models/Party');
const GoodsSupply = require('../models/GoodsSupply');
const { calculatePayrollBreakdown } = require('./payroll.service');
const { paiseToRupees } = require('../utils/money');
const { toCsv } = require('../utils/csv');
const {
  getCurrentISTMonth,
  getMonthBoundsIST,
  getAllDatesInMonth,
  isMondayIST,
  toISTDateString,
} = require('../utils/timezone');

async function getAttendanceReport(month = getCurrentISTMonth()) {
  const [workers, attendanceDocs, holidays] = await Promise.all([
    Worker.find({ isActive: true }).sort({ name: 1 }).lean(),
    Attendance.find({ month }).lean(),
    Holiday.find({ month }).lean(),
  ]);

  const todayStr = toISTDateString(new Date());
  const currentMonth = getCurrentISTMonth();
  const { year, month: m, daysInMonth, endDateStr } = getMonthBoundsIST(month);
  const asOfDate =
    month === currentMonth ? todayStr : month < currentMonth ? endDateStr : '';
  const holidayMap = new Map(holidays.map((h) => [h.date, h]));

  const byWorker = new Map();
  for (const a of attendanceDocs) {
    const k = String(a.workerId);
    if (!byWorker.has(k)) byWorker.set(k, []);
    byWorker.get(k).push(a);
  }

  return workers.map((w) => {
    const workerRecords = (byWorker.get(String(w._id)) || []).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const recordMap = new Map(workerRecords.map((r) => [r.date, r]));

    const coveredFromDate = workerRecords.length > 0 ? workerRecords[0].date : '';
    const lastMarkedDate =
      workerRecords.length > 0 ? workerRecords[workerRecords.length - 1].date : '';
    const coveredToDate = !coveredFromDate
      ? ''
      : asOfDate && asOfDate > lastMarkedDate
      ? asOfDate
      : lastMarkedDate;

    const effectiveCheckEnd = coveredToDate || asOfDate;
    const allDatesUpToEnd = effectiveCheckEnd
      ? getAllDatesInMonth(year, m).filter((d) => d <= effectiveCheckEnd)
      : [];

    // Filter dates to coveredFromDate..coveredToDate so pre-start holidays/Mondays are not auto-counted
    const scopedDates = coveredFromDate
      ? allDatesUpToEnd.filter((d) => d >= coveredFromDate && d <= coveredToDate)
      : [];

    const notMarkedDates = [];
    for (const d of allDatesUpToEnd) {
      if (recordMap.has(d)) continue;
      if (!coveredFromDate || d < coveredFromDate) {
        notMarkedDates.push(d);
      } else if (!isMondayIST(d) && !holidayMap.has(d)) {
        notMarkedDates.push(d);
      }
    }

    // Calculate summary using only dates from coveredFromDate..coveredToDate
    const scopedHolidays = coveredFromDate
      ? holidays.filter((h) => h.date >= coveredFromDate && h.date <= coveredToDate)
      : [];

    let presentFullDays = 0;
    let halfDays = 0;
    let unpaidDays = 0;
    let paidLeaveDays = 0;
    let weeklyOffDays = 0;
    let paidHolidayDays = 0;
    let unpaidHolidayDays = 0;
    let overtimeHours = 0;
    let mondayHours = 0;
    let holidayHours = 0;
    let totalExtraPayPaise = 0;

    for (const d of scopedDates) {
      const r = recordMap.get(d);
      const h = holidayMap.get(d);
      const isMon = isMondayIST(d);
      if (r) {
        overtimeHours += Number(r.overtimeHours || 0);
        mondayHours += Number(r.mondayWorkedHours || 0);
        holidayHours += Number(r.holidayWorkedHours || 0);
        totalExtraPayPaise +=
          Number(r.overtimePayPaise || 0) +
          Number(r.mondayPayPaise || 0) +
          Number(r.holidayPayPaise || 0);

        if (r.status === 'PRESENT_FULL') presentFullDays += 1;
        else if (r.status === 'HALF_DAY') halfDays += 1;
        else if (r.status === 'PAID_LEAVE') paidLeaveDays += 1;
        else if (r.status === 'WEEKLY_OFF') weeklyOffDays += 1;
        else if (r.status === 'HOLIDAY') {
          if (r.isPaidHoliday || h?.isPaid) paidHolidayDays += 1;
          else unpaidHolidayDays += 1;
        } else if (r.status === 'ABSENT' || r.status === 'UNPAID_LEAVE') {
          unpaidDays += 1;
        }
      } else if (isMon) {
        weeklyOffDays += 1;
      } else if (h) {
        if (h.isPaid) paidHolidayDays += 1;
        else unpaidHolidayDays += 1;
      }
    }

    // Also include any marked records outside scopedDates (if future-dated)
    for (const r of workerRecords) {
      if (scopedDates.includes(r.date)) continue;
      overtimeHours += Number(r.overtimeHours || 0);
      mondayHours += Number(r.mondayWorkedHours || 0);
      holidayHours += Number(r.holidayWorkedHours || 0);
      totalExtraPayPaise +=
        Number(r.overtimePayPaise || 0) +
        Number(r.mondayPayPaise || 0) +
        Number(r.holidayPayPaise || 0);
      if (r.status === 'PRESENT_FULL') presentFullDays += 1;
      else if (r.status === 'HALF_DAY') halfDays += 1;
      else if (r.status === 'PAID_LEAVE') paidLeaveDays += 1;
      else if (r.status === 'WEEKLY_OFF') weeklyOffDays += 1;
      else if (r.status === 'HOLIDAY') {
        if (r.isPaidHoliday) paidHolidayDays += 1;
        else unpaidHolidayDays += 1;
      } else if (r.status === 'ABSENT' || r.status === 'UNPAID_LEAVE') {
        unpaidDays += 1;
      }
    }

    const paidDays = Number(
      (presentFullDays + paidLeaveDays + weeklyOffDays + paidHolidayDays + halfDays * 0.5).toFixed(2)
    );
    const mondayWorkedDays = workerRecords.filter((r) => Number(r.mondayWorkedHours || 0) > 0).length;
    const totalExtraHours = Number((overtimeHours + mondayHours + holidayHours).toFixed(2));
    const daysCovered = scopedDates.length;

    return {
      workerId: w._id,
      employeeCode: w.employeeCode,
      name: w.name,
      month,
      coveredFromDate,
      coveredToDate,
      daysTillNow: daysCovered,
      daysInMonth,
      notMarkedCount: notMarkedDates.length,
      notMarkedDates,
      presentFullDays,
      halfDays,
      paidLeaveDays,
      weeklyOffDays,
      paidHolidayDays,
      unpaidHolidayDays,
      unpaidDays,
      unpaidTotalDays: unpaidDays + unpaidHolidayDays,
      paidDays,
      overtimeHours: Number(overtimeHours.toFixed(2)),
      mondayHours: Number(mondayHours.toFixed(2)),
      holidayHours: Number(holidayHours.toFixed(2)),
      mondayWorkedDays,
      workedOnMonday: mondayWorkedDays > 0,
      totalExtraHours,
      totalExtraPayPaise,
      _scopedHolidaysCount: scopedHolidays.length,
    };
  });
}

async function getPayrollReport(month = getCurrentISTMonth()) {
  const payrolls = await Payroll.find({ month })
    .populate('workerId', 'name employeeCode')
    .sort({ createdAt: -1 })
    .lean();

  return payrolls.map((p) => ({
    payrollId: p._id,
    employeeCode: p.rateSnapshot?.employeeCode || p.workerId?.employeeCode || '',
    workerName: p.rateSnapshot?.workerName || p.workerId?.name || '',
    month: p.month,
    status: p.status,
    paidDays: p.attendanceSummary?.paidDays ?? 0,
    baseEarnedPaise: p.baseEarnedPaise,
    overtimeEarningsPaise: p.overtimeEarningsPaise,
    mondayEarningsPaise: p.mondayEarningsPaise,
    holidayEarningsPaise: p.holidayEarningsPaise,
    bonusesPaise: p.bonusesPaise,
    deductionsPaise: p.deductionsPaise,
    advancesDeductedPaise: p.advancesDeductedPaise,
    grossEarningsPaise: p.grossEarningsPaise,
    netPayablePaise: p.netPayablePaise,
    totalPaidPaise: p.totalPaidPaise,
    remainingBalancePaise: p.remainingBalancePaise,
  }));
}

async function getOvertimeReport(month = getCurrentISTMonth()) {
  const records = await Attendance.find({
    month,
    $or: [
      { overtimeHours: { $gt: 0 } },
      { mondayWorkedHours: { $gt: 0 } },
      { holidayWorkedHours: { $gt: 0 } },
    ],
  })
    .populate('workerId', 'name employeeCode')
    .sort({ date: 1 })
    .lean();

  return records.map((r) => ({
    date: r.date,
    employeeCode: r.workerId?.employeeCode || '',
    workerName: r.workerId?.name || '',
    status: r.status,
    actualHours: r.actualHours,
    overtimeHours: r.overtimeHours,
    overtimePayPaise: r.overtimePayPaise,
    mondayWorkedHours: r.mondayWorkedHours,
    mondayPayPaise: r.mondayPayPaise,
    holidayWorkedHours: r.holidayWorkedHours,
    holidayPayPaise: r.holidayPayPaise,
    totalExtraPayPaise: r.overtimePayPaise + r.mondayPayPaise + r.holidayPayPaise,
  }));
}

async function getAdvanceReport() {
  const advances = await SalaryAdvance.find()
    .populate('workerId', 'name employeeCode')
    .sort({ date: -1 })
    .lean();

  return advances.map((a) => ({
    date: a.date,
    employeeCode: a.workerId?.employeeCode || '',
    workerName: a.workerId?.name || '',
    amountPaise: a.amountPaise,
    deductedPaise: a.deductedPaise,
    remainingPaise: Math.max(0, a.amountPaise - a.deductedPaise),
    paymentMode: a.paymentMode,
    reference: a.reference || '',
    status: a.status,
  }));
}

async function getSalaryPaymentReport(month) {
  const filter = month ? { month } : {};
  const payments = await SalaryPayment.find(filter)
    .populate('workerId', 'name employeeCode')
    .sort({ date: -1 })
    .lean();

  return payments.map((p) => ({
    date: p.date,
    month: p.month,
    employeeCode: p.workerId?.employeeCode || '',
    workerName: p.workerId?.name || '',
    amountPaise: p.amountPaise,
    method: p.method,
    reference: p.reference || '',
    isCorrection: p.isCorrection,
    notes: p.notes || '',
  }));
}

async function getReceivablesReport() {
  const parties = await Party.find({ isActive: true })
    .sort({ outstandingBalancePaise: -1, name: 1 })
    .lean();

  return parties.map((p) => ({
    partyId: p._id,
    name: p.name,
    contactPerson: p.contactPerson || '',
    phone: p.phone || '',
    openingBalancePaise: p.openingBalancePaise,
    totalSuppliedPaise: p.totalSuppliedPaise,
    totalPaidPaise: p.totalPaidPaise,
    outstandingBalancePaise: p.outstandingBalancePaise,
  }));
}

async function getGoodsSuppliedReport({ month, from, to } = {}) {
  const filter = {};
  if (month) {
    filter.month = month;
  } else if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to) filter.date.$lte = to;
  }

  const supplies = await GoodsSupply.find(filter)
    .populate('partyId', 'name')
    .sort({ date: -1 })
    .lean();

  return supplies.map((s) => ({
    date: s.date,
    partyName: s.partyId?.name || '',
    challanNumber: s.challanNumber || '',
    itemsCount: s.items.length,
    itemsSummary: s.items.map((i) => `${i.itemName} (${i.quantity} ${i.unit})`).join('; '),
    totalAmountPaise: s.totalAmountPaise,
    notes: s.notes || '',
  }));
}

const REPORT_CSV_HEADERS = {
  attendance: [
    { label: 'Employee Code', key: 'employeeCode' },
    { label: 'Worker Name', key: 'name' },
    { label: 'Month', key: 'month' },
    {
      label: 'Covered Dates',
      value: (r) =>
        r.coveredFromDate && r.coveredToDate ? `${r.coveredFromDate} to ${r.coveredToDate}` : 'Not Started',
    },
    { label: 'Days Covered', value: (r) => `${r.daysTillNow}/${r.daysInMonth}` },
    { label: 'Not Marked Count', key: 'notMarkedCount' },
    {
      label: 'Not Marked Dates',
      value: (r) => (r.notMarkedDates?.length ? r.notMarkedDates.join(', ') : 'None'),
    },
    { label: 'Present Days', key: 'presentFullDays' },
    { label: 'Half Days', key: 'halfDays' },
    { label: 'Monday Leave (Weekly Off)', key: 'weeklyOffDays' },
    { label: 'Monday Worked', value: (r) => (r.workedOnMonday ? `Yes (${r.mondayHours}h)` : 'No') },
    { label: 'Paid Leaves', key: 'paidLeaveDays' },
    { label: 'Paid Holidays', key: 'paidHolidayDays' },
    { label: 'Absent / Unpaid Days', key: 'unpaidTotalDays' },
    { label: 'Total Paid Days', key: 'paidDays' },
    { label: 'Overtime Hours', key: 'overtimeHours' },
    { label: 'Monday Hours', key: 'mondayHours' },
    { label: 'Holiday Hours', key: 'holidayHours' },
    { label: 'Total Extra Hours', key: 'totalExtraHours' },
    { label: 'Total Extra Pay (INR)', value: (r) => paiseToRupees(r.totalExtraPayPaise) },
  ],
  payroll: [
    { label: 'Employee Code', key: 'employeeCode' },
    { label: 'Worker Name', key: 'workerName' },
    { label: 'Month', key: 'month' },
    { label: 'Status', key: 'status' },
    { label: 'Paid Days', key: 'paidDays' },
    { label: 'Base Earned (INR)', value: (r) => paiseToRupees(r.baseEarnedPaise) },
    { label: 'Overtime (INR)', value: (r) => paiseToRupees(r.overtimeEarningsPaise) },
    { label: 'Monday Pay (INR)', value: (r) => paiseToRupees(r.mondayEarningsPaise) },
    { label: 'Holiday Pay (INR)', value: (r) => paiseToRupees(r.holidayEarningsPaise) },
    { label: 'Bonuses (INR)', value: (r) => paiseToRupees(r.bonusesPaise) },
    { label: 'Deductions (INR)', value: (r) => paiseToRupees(r.deductionsPaise) },
    { label: 'Advances Deducted (INR)', value: (r) => paiseToRupees(r.advancesDeductedPaise) },
    { label: 'Gross Earnings (INR)', value: (r) => paiseToRupees(r.grossEarningsPaise) },
    { label: 'Net Payable (INR)', value: (r) => paiseToRupees(r.netPayablePaise) },
    { label: 'Total Paid (INR)', value: (r) => paiseToRupees(r.totalPaidPaise) },
    { label: 'Remaining Balance (INR)', value: (r) => paiseToRupees(r.remainingBalancePaise) },
  ],
  overtime: [
    { label: 'Date', key: 'date' },
    { label: 'Employee Code', key: 'employeeCode' },
    { label: 'Worker Name', key: 'workerName' },
    { label: 'Status', key: 'status' },
    { label: 'Actual Hours', key: 'actualHours' },
    { label: 'OT Hours', key: 'overtimeHours' },
    { label: 'OT Pay (INR)', value: (r) => paiseToRupees(r.overtimePayPaise) },
    { label: 'Monday Hours', key: 'mondayWorkedHours' },
    { label: 'Monday Pay (INR)', value: (r) => paiseToRupees(r.mondayPayPaise) },
    { label: 'Holiday Hours', key: 'holidayWorkedHours' },
    { label: 'Holiday Pay (INR)', value: (r) => paiseToRupees(r.holidayPayPaise) },
    { label: 'Total Extra Pay (INR)', value: (r) => paiseToRupees(r.totalExtraPayPaise) },
  ],
  advances: [
    { label: 'Date', key: 'date' },
    { label: 'Employee Code', key: 'employeeCode' },
    { label: 'Worker Name', key: 'workerName' },
    { label: 'Amount (INR)', value: (r) => paiseToRupees(r.amountPaise) },
    { label: 'Deducted (INR)', value: (r) => paiseToRupees(r.deductedPaise) },
    { label: 'Remaining (INR)', value: (r) => paiseToRupees(r.remainingPaise) },
    { label: 'Mode', key: 'paymentMode' },
    { label: 'Reference', key: 'reference' },
    { label: 'Status', key: 'status' },
  ],
  'salary-payments': [
    { label: 'Date', key: 'date' },
    { label: 'Month', key: 'month' },
    { label: 'Employee Code', key: 'employeeCode' },
    { label: 'Worker Name', key: 'workerName' },
    { label: 'Amount (INR)', value: (r) => paiseToRupees(r.amountPaise) },
    { label: 'Method', key: 'method' },
    { label: 'Reference', key: 'reference' },
    { label: 'Type', value: (r) => (r.isCorrection ? 'Correction' : 'Payment') },
    { label: 'Notes', key: 'notes' },
  ],
  receivables: [
    { label: 'Party Name', key: 'name' },
    { label: 'Contact Person', key: 'contactPerson' },
    { label: 'Phone', key: 'phone' },
    { label: 'Opening Balance (INR)', value: (r) => paiseToRupees(r.openingBalancePaise) },
    { label: 'Goods Supplied (INR)', value: (r) => paiseToRupees(r.totalSuppliedPaise) },
    { label: 'Payments Received (INR)', value: (r) => paiseToRupees(r.totalPaidPaise) },
    { label: 'Outstanding Balance (INR)', value: (r) => paiseToRupees(r.outstandingBalancePaise) },
  ],
  'goods-supplied': [
    { label: 'Date', key: 'date' },
    { label: 'Party Name', key: 'partyName' },
    { label: 'Challan No.', key: 'challanNumber' },
    { label: 'Items', key: 'itemsSummary' },
    { label: 'Total Amount (INR)', value: (r) => paiseToRupees(r.totalAmountPaise) },
    { label: 'Notes', key: 'notes' },
  ],
};

function formatReportCsv(reportKey, rows) {
  const headers = REPORT_CSV_HEADERS[reportKey];
  if (!headers) return '';
  return toCsv(headers, rows);
}

module.exports = {
  getAttendanceReport,
  getPayrollReport,
  getOvertimeReport,
  getAdvanceReport,
  getSalaryPaymentReport,
  getReceivablesReport,
  getGoodsSuppliedReport,
  formatReportCsv,
};
