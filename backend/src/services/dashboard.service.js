const Worker = require('../models/Worker');
const Attendance = require('../models/Attendance');
const Holiday = require('../models/Holiday');
const Payroll = require('../models/Payroll');
const SalaryAdvance = require('../models/SalaryAdvance');
const SalaryPayment = require('../models/SalaryPayment');
const Party = require('../models/Party');
const GoodsSupply = require('../models/GoodsSupply');
const PartyPayment = require('../models/PartyPayment');
const { ATTENDANCE_STATUS } = require('../config/constants');
const { toISTDateString, getCurrentISTMonth } = require('../utils/timezone');
const { calculatePayrollBreakdown } = require('./payroll.service');
const attendanceService = require('./attendance.service');

async function getAdminDashboard() {
  const today = toISTDateString(new Date());
  const currentMonth = getCurrentISTMonth();

  const [
    activeWorkers,
    todayAttendance,
    monthAttendance,
    monthHolidays,
    monthPayrolls,
    allPendingPayrolls,
    openAdvances,
    activeParties,
    todaySupplies,
    recentSalaryPayments,
    recentAdvances,
    recentSupplies,
    recentPartyPayments,
  ] = await Promise.all([
    Worker.find({ isActive: true }).lean(),
    Attendance.find({ date: today }).lean(),
    Attendance.find({ month: currentMonth }).lean(),
    Holiday.find({ month: currentMonth }).lean(),
    Payroll.find({ month: currentMonth }).lean(),
    Payroll.find({ remainingBalancePaise: { $gt: 0 } }).lean(),
    SalaryAdvance.find({ status: { $in: ['OPEN', 'PARTIALLY_DEDUCTED'] } }).lean(),
    Party.find({ isActive: true }).lean(),
    GoodsSupply.find({ date: today }).lean(),
    SalaryPayment.find().populate('workerId', 'name').sort({ createdAt: -1 }).limit(5).lean(),
    SalaryAdvance.find().populate('workerId', 'name').sort({ createdAt: -1 }).limit(5).lean(),
    GoodsSupply.find().populate('partyId', 'name').sort({ createdAt: -1 }).limit(5).lean(),
    PartyPayment.find().populate('partyId', 'name').sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  let todayPresentCount = 0;
  let todayAbsentCount = 0;
  let todayOnLeaveCount = 0;

  for (const a of todayAttendance) {
    if (a.status === ATTENDANCE_STATUS.PRESENT_FULL || a.status === ATTENDANCE_STATUS.HALF_DAY) {
      todayPresentCount += 1;
    } else if (a.status === ATTENDANCE_STATUS.ABSENT) {
      todayAbsentCount += 1;
    } else if (
      a.status === ATTENDANCE_STATUS.PAID_LEAVE ||
      a.status === ATTENDANCE_STATUS.UNPAID_LEAVE
    ) {
      todayOnLeaveCount += 1;
    }
  }

  // Monthly payroll estimate: use generated payroll if exists, else live calculation for active workers
  const payrollByWorker = new Map(monthPayrolls.map((p) => [String(p.workerId), p]));
  const attendanceByWorker = new Map();
  for (const a of monthAttendance) {
    const key = String(a.workerId);
    if (!attendanceByWorker.has(key)) attendanceByWorker.set(key, []);
    attendanceByWorker.get(key).push(a);
  }

  let monthlyPayrollEstimatePaise = 0;
  for (const p of monthPayrolls) {
    monthlyPayrollEstimatePaise += p.grossEarningsPaise;
  }
  for (const w of activeWorkers) {
    if (!payrollByWorker.has(String(w._id))) {
      const calc = calculatePayrollBreakdown({
        worker: w,
        month: currentMonth,
        attendanceRecords: attendanceByWorker.get(String(w._id)) || [],
        holidays: monthHolidays,
      });
      monthlyPayrollEstimatePaise += calc.grossEarningsPaise;
    }
  }

  // Use the latest payroll per worker so carried-forward balances are not double-counted
  const latestPayrollByWorker = new Map();
  for (const p of allPendingPayrolls) {
    const k = String(p.workerId);
    const existing = latestPayrollByWorker.get(k);
    if (!existing || p.month > existing.month) {
      latestPayrollByWorker.set(k, p);
    }
  }
  const pendingSalariesPaise = Array.from(latestPayrollByWorker.values()).reduce(
    (sum, p) => sum + Math.max(0, p.remainingBalancePaise),
    0
  );
  const totalAdvancesOutstandingPaise = openAdvances.reduce(
    (sum, a) => sum + Math.max(0, a.amountPaise - a.deductedPaise),
    0
  );
  const partyReceivablesPaise = activeParties.reduce(
    (sum, p) => sum + p.outstandingBalancePaise,
    0
  );
  const todayGoodsSuppliedPaise = todaySupplies.reduce((sum, s) => sum + s.totalAmountPaise, 0);

  const recentTransactions = [
    ...recentSalaryPayments.map((p) => ({
      id: String(p._id),
      type: 'SALARY_PAYMENT',
      label: `Salary Paid: ${p.workerId?.name || 'Worker'}`,
      date: p.date,
      amountPaise: p.amountPaise,
      createdAt: p.createdAt,
    })),
    ...recentAdvances.map((a) => ({
      id: String(a._id),
      type: 'ADVANCE',
      label: `Advance Given: ${a.workerId?.name || 'Worker'}`,
      date: a.date,
      amountPaise: a.amountPaise,
      createdAt: a.createdAt,
    })),
    ...recentSupplies.map((s) => ({
      id: String(s._id),
      type: 'GOODS_SUPPLY',
      label: `Goods Supplied: ${s.partyId?.name || 'Party'}`,
      date: s.date,
      amountPaise: s.totalAmountPaise,
      createdAt: s.createdAt,
    })),
    ...recentPartyPayments.map((pp) => ({
      id: String(pp._id),
      type: 'PARTY_PAYMENT',
      label: `Party Payment: ${pp.partyId?.name || 'Party'}`,
      date: pp.date,
      amountPaise: pp.amountPaise,
      createdAt: pp.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 12);

  const topReceivables = [...activeParties]
    .filter((p) => p.outstandingBalancePaise > 0)
    .sort((a, b) => b.outstandingBalancePaise - a.outstandingBalancePaise)
    .slice(0, 6)
    .map((p) => ({
      name: p.name,
      outstandingRupees: Math.round(p.outstandingBalancePaise / 100),
    }));

  return {
    today,
    currentMonth,
    kpis: {
      totalActiveWorkers: activeWorkers.length,
      todayPresentCount,
      todayAbsentCount,
      todayOnLeaveCount,
      monthlyPayrollEstimatePaise,
      pendingSalariesPaise,
      totalAdvancesOutstandingPaise,
      partyReceivablesPaise,
      todayGoodsSuppliedPaise,
    },
    topReceivables,
    recentTransactions,
  };
}

async function getWorkerDashboard(workerId, monthInput) {
  const month = monthInput || getCurrentISTMonth();

  const [worker, monthlyCal, holidays, attendanceDocs, payroll, allPayrolls, advances, payments] =
    await Promise.all([
      Worker.findById(workerId).lean(),
      attendanceService.getMonthlyAttendance({ month, workerId }),
      Holiday.find({ month }).lean(),
      Attendance.find({ workerId, month }).lean(),
      Payroll.findOne({ workerId, month }).lean(),
      Payroll.find({ workerId }).sort({ month: -1 }).lean(),
      SalaryAdvance.find({ workerId }).sort({ date: -1 }).lean(),
      SalaryPayment.find({ workerId }).sort({ date: -1 }).lean(),
    ]);

  const estimate = calculatePayrollBreakdown({
    worker,
    month,
    attendanceRecords: attendanceDocs,
    holidays,
    bonusesPaise: payroll?.bonusesPaise || 0,
    deductionsPaise: payroll?.deductionsPaise || 0,
    advancesDeductedPaise: payroll?.advancesDeductedPaise || 0,
  });

  const outstandingAdvancesPaise = advances.reduce(
    (sum, a) => sum + Math.max(0, a.amountPaise - a.deductedPaise),
    0
  );
  const totalPaymentsReceivedThisMonthPaise = payments
    .filter((p) => p.month === month)
    .reduce((sum, p) => sum + p.amountPaise, 0);

  const remainingSalaryPaise = payroll
    ? payroll.remainingBalancePaise
    : Math.max(0, estimate.netPayablePaise - totalPaymentsReceivedThisMonthPaise);

  return {
    month,
    worker: {
      _id: worker._id,
      name: worker.name,
      employeeCode: worker.employeeCode,
      monthlyBaseSalaryPaise: worker.monthlyBaseSalaryPaise,
      salaryType: worker.salaryType,
    },
    calendar: monthlyCal.calendar,
    summary: estimate.attendanceSummary,
    salary: {
      estimatedGrossPaise: payroll ? payroll.grossEarningsPaise : estimate.grossEarningsPaise,
      estimatedNetPaise: payroll ? payroll.netPayablePaise : estimate.netPayablePaise,
      paidThisMonthPaise: payroll ? payroll.totalPaidPaise : totalPaymentsReceivedThisMonthPaise,
      remainingSalaryPaise,
      outstandingAdvancesPaise,
      payrollStatus: payroll?.status || 'ESTIMATE',
    },
    recentPayrolls: allPayrolls.slice(0, 6),
    recentAdvances: advances.slice(0, 5),
    recentPayments: payments.slice(0, 5),
  };
}

module.exports = {
  getAdminDashboard,
  getWorkerDashboard,
};
