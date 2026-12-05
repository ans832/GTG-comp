const Payroll = require('../models/Payroll');
const Worker = require('../models/Worker');
const Attendance = require('../models/Attendance');
const Holiday = require('../models/Holiday');
const SalaryAdvance = require('../models/SalaryAdvance');
const SalaryPayment = require('../models/SalaryPayment');
const { ATTENDANCE_STATUS, PAYROLL_STATUS, SALARY_TYPE } = require('../config/constants');
const ApiError = require('../utils/ApiError');
const { roundPaise } = require('../utils/money');
const {
  getMonthBoundsIST,
  getAllDatesInMonth,
  isMondayIST,
  toISTDateString,
  getCurrentISTMonth,
} = require('../utils/timezone');

function getPreviousMonth(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, '0')}`;
}
const { runInTransaction } = require('../utils/transaction');
const { recordAudit } = require('./audit.service');
const advanceService = require('./advance.service');

/**
 * Pure payroll calculation engine.
 * Calculates base pay, weekly offs, paid/unpaid holidays, half days, overtime, Monday/holiday earnings.
 */
function calculatePayrollBreakdown({
  worker,
  month,
  attendanceRecords = [],
  holidays = [],
  bonusesPaise = 0,
  deductionsPaise = 0,
  advancesDeductedPaise = 0,
  previousMonthBalancePaise = 0,
  asOfDate = toISTDateString(new Date()),
}) {
  const { year, month: m, daysInMonth, startDateStr, endDateStr } = getMonthBoundsIST(month);
  const allDates = getAllDatesInMonth(year, m);

  const attendanceMap = new Map(attendanceRecords.map((r) => [r.date, r]));
  const holidayMap = new Map(holidays.map((h) => [h.date, h]));

  const sortedMarkedDates = attendanceRecords.map((r) => r.date).sort();
  const effectiveStartDate = sortedMarkedDates.length > 0 ? sortedMarkedDates[0] : null;
  const lastMarkedDate = sortedMarkedDates.length > 0 ? sortedMarkedDates[sortedMarkedDates.length - 1] : null;
  const effectiveEndDate =
    lastMarkedDate && lastMarkedDate > asOfDate ? lastMarkedDate : asOfDate;

  const currentMonth = getCurrentISTMonth();
  const coveredFromDate = effectiveStartDate || (month < currentMonth ? startDateStr : '');
  const coveredToDate = effectiveStartDate
    ? effectiveEndDate >= effectiveStartDate
      ? effectiveEndDate
      : lastMarkedDate
    : month < currentMonth
    ? endDateStr
    : '';
  const coveredDaysCount =
    coveredFromDate && coveredToDate
      ? allDates.filter((d) => d >= coveredFromDate && d <= coveredToDate).length
      : 0;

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
  let overtimeEarningsPaise = 0;
  let mondayEarningsPaise = 0;
  let holidayEarningsPaise = 0;

  for (const date of allDates) {
    const record = attendanceMap.get(date);
    const holiday = holidayMap.get(date);
    const isMon = isMondayIST(date);

    if (record) {
      overtimeHours += Number(record.overtimeHours || 0);
      mondayHours += Number(record.mondayWorkedHours || 0);
      holidayHours += Number(record.holidayWorkedHours || 0);
      overtimeEarningsPaise += Number(record.overtimePayPaise || 0);
      mondayEarningsPaise += Number(record.mondayPayPaise || 0);
      holidayEarningsPaise += Number(record.holidayPayPaise || 0);

      switch (record.status) {
        case ATTENDANCE_STATUS.PRESENT_FULL:
          presentFullDays += 1;
          break;
        case ATTENDANCE_STATUS.HALF_DAY:
          halfDays += 1;
          break;
        case ATTENDANCE_STATUS.PAID_LEAVE:
          paidLeaveDays += 1;
          break;
        case ATTENDANCE_STATUS.WEEKLY_OFF:
          weeklyOffDays += 1;
          break;
        case ATTENDANCE_STATUS.HOLIDAY:
          if (record.isPaidHoliday || holiday?.isPaid) {
            paidHolidayDays += 1;
          } else {
            unpaidHolidayDays += 1;
          }
          break;
        case ATTENDANCE_STATUS.ABSENT:
        case ATTENDANCE_STATUS.UNPAID_LEAVE:
          unpaidDays += 1;
          break;
        default:
          break;
      }
    } else if (effectiveStartDate && date >= effectiveStartDate && date <= effectiveEndDate && isMon) {
      weeklyOffDays += 1;
    } else if (effectiveStartDate && date >= effectiveStartDate && date <= effectiveEndDate && holiday) {
      if (holiday.isPaid) {
        paidHolidayDays += 1;
      } else {
        unpaidHolidayDays += 1;
      }
    }
  }

  const paidDays = Number(
    (presentFullDays + paidLeaveDays + weeklyOffDays + paidHolidayDays + halfDays * 0.5).toFixed(2)
  );
  const dailyRatePaise = Number(worker.monthlyBaseSalaryPaise || 0) / daysInMonth;

  let baseEarnedPaise = 0;
  if (worker.salaryType === SALARY_TYPE.ATTENDANCE_BASED) {
    baseEarnedPaise = roundPaise(paidDays * dailyRatePaise);
  } else {
    // FIXED_MONTHLY:
    // For current/partial covered period (or mid-month start), prorate to the covered period till now.
    // For full completed past months, use monthlyBaseSalaryPaise minus unpaid deductions.
    const unpaidEquivalentDays = unpaidDays + unpaidHolidayDays + halfDays * 0.5;
    const isFullCompletedMonth =
      month < currentMonth &&
      (!effectiveStartDate || effectiveStartDate === startDateStr) &&
      coveredToDate === endDateStr;

    if (isFullCompletedMonth) {
      baseEarnedPaise = Math.max(
        0,
        Number(worker.monthlyBaseSalaryPaise || 0) - roundPaise(unpaidEquivalentDays * dailyRatePaise)
      );
    } else if (coveredDaysCount > 0) {
      const effectivePaidDays = Math.max(0, coveredDaysCount - unpaidEquivalentDays);
      baseEarnedPaise = roundPaise(effectivePaidDays * dailyRatePaise);
    }
  }

  const grossEarningsPaise =
    baseEarnedPaise +
    overtimeEarningsPaise +
    mondayEarningsPaise +
    holidayEarningsPaise +
    Number(bonusesPaise || 0);

  const rawNetPayablePaise =
    grossEarningsPaise +
    Number(previousMonthBalancePaise || 0) -
    Number(deductionsPaise || 0) -
    Number(advancesDeductedPaise || 0);

  const netPayablePaise = Math.max(0, rawNetPayablePaise);

  return {
    coveredFromDate,
    coveredToDate,
    rateSnapshot: {
      workerName: worker.name,
      employeeCode: worker.employeeCode,
      salaryType: worker.salaryType,
      monthlyBaseSalaryPaise: worker.monthlyBaseSalaryPaise,
      standardDailyHours: worker.standardDailyHours,
      overtimeHourlyRatePaise: worker.overtimeHourlyRatePaise,
      mondayHourlyRatePaise: worker.mondayHourlyRatePaise,
      holidayHourlyRatePaise: worker.holidayHourlyRatePaise,
      daysInMonth,
    },
    attendanceSummary: {
      presentFullDays,
      halfDays,
      unpaidDays,
      paidLeaveDays,
      weeklyOffDays,
      paidHolidayDays,
      unpaidHolidayDays,
      paidDays,
      overtimeHours: Number(overtimeHours.toFixed(2)),
      mondayHours: Number(mondayHours.toFixed(2)),
      holidayHours: Number(holidayHours.toFixed(2)),
    },
    baseSalaryPaise: worker.monthlyBaseSalaryPaise,
    baseEarnedPaise,
    overtimeEarningsPaise,
    mondayEarningsPaise,
    holidayEarningsPaise,
    bonusesPaise: Number(bonusesPaise || 0),
    deductionsPaise: Number(deductionsPaise || 0),
    advancesDeductedPaise: Number(advancesDeductedPaise || 0),
    previousMonthBalancePaise: Number(previousMonthBalancePaise || 0),
    grossEarningsPaise,
    rawNetPayablePaise,
    netPayablePaise,
  };
}

function calculateTillDateEstimate({
  worker,
  month,
  attendanceRecords = [],
  holidays = [],
  previousMonthBalancePaise = 0,
  paidThisMonthPaise = 0,
  totalOutstandingAdvancePaise = 0,
}) {
  const todayStr = toISTDateString(new Date());
  const currentMonth = getCurrentISTMonth();
  const { year, month: m, daysInMonth } = getMonthBoundsIST(month);
  const cutoffDate = month === currentMonth ? todayStr : `${month}-${String(daysInMonth).padStart(2, '0')}`;

  const filteredAttendance = attendanceRecords.filter((r) => r.date <= cutoffDate);
  const sortedMarkedDates = filteredAttendance.map((r) => r.date).sort();
  const effectiveStartDate = sortedMarkedDates.length > 0 ? sortedMarkedDates[0] : null;

  const filteredHolidays = holidays.filter((h) => h.date <= cutoffDate);
  const allDates = effectiveStartDate
    ? getAllDatesInMonth(year, m).filter((d) => d >= effectiveStartDate && d <= cutoffDate)
    : [];
  const daysElapsed = allDates.length;

  const attendanceMap = new Map(filteredAttendance.map((r) => [r.date, r]));
  const holidayMap = new Map(filteredHolidays.map((h) => [h.date, h]));

  let unpaidDaysSoFar = 0;
  let paidDaysSoFar = 0;
  let extraPaySoFarPaise = 0;

  for (const d of allDates) {
    const r = attendanceMap.get(d);
    const h = holidayMap.get(d);
    const isMon = isMondayIST(d);

    if (r) {
      extraPaySoFarPaise +=
        Number(r.overtimePayPaise || 0) +
        Number(r.mondayPayPaise || 0) +
        Number(r.holidayPayPaise || 0);

      if (r.status === ATTENDANCE_STATUS.PRESENT_FULL || r.status === ATTENDANCE_STATUS.PAID_LEAVE || r.status === ATTENDANCE_STATUS.WEEKLY_OFF) {
        paidDaysSoFar += 1;
      } else if (r.status === ATTENDANCE_STATUS.HALF_DAY) {
        paidDaysSoFar += 0.5;
        unpaidDaysSoFar += 0.5;
      } else if (r.status === ATTENDANCE_STATUS.HOLIDAY) {
        if (r.isPaidHoliday || h?.isPaid) paidDaysSoFar += 1;
        else unpaidDaysSoFar += 1;
      } else if (r.status === ATTENDANCE_STATUS.ABSENT || r.status === ATTENDANCE_STATUS.UNPAID_LEAVE) {
        unpaidDaysSoFar += 1;
      }
    } else if (isMon || h?.isPaid) {
      paidDaysSoFar += 1;
    } else if (h && !h.isPaid) {
      unpaidDaysSoFar += 1;
    }
  }

  const dailyRatePaise = Number(worker.monthlyBaseSalaryPaise || 0) / daysInMonth;
  let baseEarnedTillDatePaise = 0;
  if (worker.salaryType === SALARY_TYPE.ATTENDANCE_BASED) {
    baseEarnedTillDatePaise = roundPaise(paidDaysSoFar * dailyRatePaise);
  } else {
    const effectivePaidDays = Math.max(0, daysElapsed - unpaidDaysSoFar);
    baseEarnedTillDatePaise = roundPaise(effectivePaidDays * dailyRatePaise);
  }

  const grossTillDatePaise = baseEarnedTillDatePaise + extraPaySoFarPaise;
  const netPayableTillDatePaise =
    grossTillDatePaise +
    Number(previousMonthBalancePaise || 0) -
    Number(totalOutstandingAdvancePaise || 0) -
    Number(paidThisMonthPaise || 0);

  return {
    asOfDate: cutoffDate,
    daysElapsed,
    daysInMonth,
    baseEarnedTillDatePaise,
    extraPaySoFarPaise,
    grossTillDatePaise,
    previousMonthBalancePaise: Number(previousMonthBalancePaise || 0),
    paidThisMonthPaise: Number(paidThisMonthPaise || 0),
    totalOutstandingAdvancePaise: Number(totalOutstandingAdvancePaise || 0),
    netPayableTillDatePaise,
  };
}

async function previewPayroll({ workerId, month }) {
  const prevMonth = getPreviousMonth(month);
  const [worker, attendanceRecords, holidays, outstandingAdvances, existingPayroll, prevPayroll, monthPayments] =
    await Promise.all([
      Worker.findById(workerId).lean(),
      Attendance.find({ workerId, month }).lean(),
      Holiday.find({ month }).lean(),
      advanceService.getOutstandingAdvancesForWorker(workerId),
      Payroll.findOne({ workerId, month }).lean(),
      Payroll.findOne({ workerId, month: prevMonth }).lean(),
      SalaryPayment.find({ workerId, month }).lean(),
    ]);

  if (!worker) {
    throw new ApiError(404, 'Worker not found.');
  }

  const totalOutstandingAdvancePaise = outstandingAdvances.reduce(
    (sum, a) => sum + (a.amountPaise - a.deductedPaise),
    0
  );
  const previousMonthBalancePaise = existingPayroll
    ? Number(existingPayroll.previousMonthBalancePaise || 0)
    : Number(prevPayroll?.closingBalancePaise || 0);
  const paidThisMonthPaise = existingPayroll
    ? Number(existingPayroll.totalPaidPaise || 0)
    : monthPayments.reduce((sum, p) => sum + p.amountPaise, 0);

  const breakdown = calculatePayrollBreakdown({
    worker,
    month,
    attendanceRecords,
    holidays,
    bonusesPaise: existingPayroll?.bonusesPaise || 0,
    deductionsPaise: existingPayroll?.deductionsPaise || 0,
    advancesDeductedPaise: existingPayroll?.advancesDeductedPaise || 0,
    previousMonthBalancePaise,
  });

  const tillDateEstimate = calculateTillDateEstimate({
    worker,
    month,
    attendanceRecords,
    holidays,
    previousMonthBalancePaise,
    paidThisMonthPaise,
    totalOutstandingAdvancePaise: existingPayroll
      ? existingPayroll.advancesDeductedPaise
      : totalOutstandingAdvancePaise,
  });

  return {
    worker: {
      _id: worker._id,
      name: worker.name,
      employeeCode: worker.employeeCode,
    },
    month,
    existingPayroll,
    totalOutstandingAdvancePaise,
    previousMonthBalancePaise,
    paidThisMonthPaise,
    tillDateEstimate,
    breakdown,
  };
}

async function reverseAdvanceAllocations(payroll, session) {
  if (!payroll.advanceAllocations || payroll.advanceAllocations.length === 0) return;

  for (const alloc of payroll.advanceAllocations) {
    const query = SalaryAdvance.findById(alloc.advanceId);
    if (session) query.session(session);
    const adv = await query;
    if (!adv) continue;

    adv.deductedPaise = Math.max(0, adv.deductedPaise - alloc.amountPaise);
    adv.deductedInPayrolls = adv.deductedInPayrolls.filter(
      (entry) => String(entry.payrollId) !== String(payroll._id)
    );
    if (adv.deductedPaise === 0) adv.status = 'OPEN';
    else if (adv.deductedPaise < adv.amountPaise) adv.status = 'PARTIALLY_DEDUCTED';
    else adv.status = 'DEDUCTED';

    await adv.save(session ? { session } : undefined);
  }
}

async function generatePayroll(
  {
    workerId,
    month,
    bonusesPaise = 0,
    deductionsPaise = 0,
    deductAdvances = true,
    maxAdvanceDeductionPaise,
    notes = '',
  },
  actor,
  ipAddress = ''
) {
  const [worker, attendanceRecords, holidays] = await Promise.all([
    Worker.findById(workerId).lean(),
    Attendance.find({ workerId, month }).lean(),
    Holiday.find({ month }).lean(),
  ]);

  if (!worker) {
    throw new ApiError(404, 'Worker not found.');
  }

  const savedPayroll = await runInTransaction(async (session) => {
    const existingQuery = Payroll.findOne({ workerId, month });
    if (session) existingQuery.session(session);
    const existing = await existingQuery;

    if (existing) {
      if (existing.status === PAYROLL_STATUS.LOCKED) {
        throw new ApiError(409, 'Payroll for this worker and month is locked.');
      }
      if (existing.status === PAYROLL_STATUS.APPROVED) {
        throw new ApiError(409, 'Payroll is approved. Reopen it to draft before regenerating.');
      }
      // Reverse any prior draft advance allocations before recalculating
      await reverseAdvanceAllocations(existing, session);
    }

    const prevMonth = getPreviousMonth(month);
    const prevQuery = Payroll.findOne({ workerId, month: prevMonth });
    if (session) prevQuery.session(session);
    const prevPayroll = await prevQuery;
    const previousMonthBalancePaise = Number(prevPayroll?.closingBalancePaise || 0);

    const baseCalc = calculatePayrollBreakdown({
      worker,
      month,
      attendanceRecords,
      holidays,
      bonusesPaise,
      deductionsPaise,
      advancesDeductedPaise: 0,
      previousMonthBalancePaise,
    });

    let advancesDeductedPaise = 0;
    const advanceAllocations = [];

    if (deductAdvances) {
      const availableForDeduction = Math.max(
        0,
        baseCalc.grossEarningsPaise + previousMonthBalancePaise - deductionsPaise
      );
      let remainingCap =
        maxAdvanceDeductionPaise !== undefined
          ? Math.min(maxAdvanceDeductionPaise, availableForDeduction)
          : availableForDeduction;

      const openAdvances = await advanceService.getOutstandingAdvancesForWorker(workerId, session);
      for (const adv of openAdvances) {
        if (remainingCap <= 0) break;
        const advRemaining = adv.amountPaise - adv.deductedPaise;
        if (advRemaining <= 0) continue;

        const take = Math.min(advRemaining, remainingCap);
        advancesDeductedPaise += take;
        remainingCap -= take;

        advanceAllocations.push({ advanceId: adv._id, amountPaise: take });
      }
    }

    const finalCalc = calculatePayrollBreakdown({
      worker,
      month,
      attendanceRecords,
      holidays,
      bonusesPaise,
      deductionsPaise,
      advancesDeductedPaise,
      previousMonthBalancePaise,
    });

    const totalPaidPaise = existing?.totalPaidPaise || 0;
    const closingBalancePaise = finalCalc.rawNetPayablePaise - totalPaidPaise;
    const remainingBalancePaise = Math.max(0, closingBalancePaise);

    let payrollDoc;
    if (existing) {
      Object.assign(existing, finalCalc, {
        advanceAllocations,
        totalPaidPaise,
        remainingBalancePaise,
        closingBalancePaise,
        notes,
        generatedBy: actor.id,
      });
      payrollDoc = await existing.save(session ? { session } : undefined);
    } else {
      const created = await Payroll.create(
        [
          {
            workerId,
            month,
            status: PAYROLL_STATUS.DRAFT,
            ...finalCalc,
            advanceAllocations,
            totalPaidPaise: 0,
            remainingBalancePaise,
            closingBalancePaise,
            notes,
            generatedBy: actor.id,
          },
        ],
        session ? { session } : undefined
      );
      payrollDoc = created[0];
    }

    // Apply advance deductions atomically
    for (const alloc of advanceAllocations) {
      const advQuery = SalaryAdvance.findById(alloc.advanceId);
      if (session) advQuery.session(session);
      const adv = await advQuery;
      if (!adv) continue;

      adv.deductedPaise += alloc.amountPaise;
      adv.deductedInPayrolls.push({
        payrollId: payrollDoc._id,
        month,
        amountPaise: alloc.amountPaise,
      });
      adv.status = adv.deductedPaise >= adv.amountPaise ? 'DEDUCTED' : 'PARTIALLY_DEDUCTED';
      await adv.save(session ? { session } : undefined);
    }

    await recordAudit({
      actor,
      action: existing ? 'PAYROLL_REGENERATED' : 'PAYROLL_GENERATED',
      entityType: 'Payroll',
      entityId: String(payrollDoc._id),
      after: {
        workerId: String(workerId),
        month,
        grossEarningsPaise: payrollDoc.grossEarningsPaise,
        advancesDeductedPaise: payrollDoc.advancesDeductedPaise,
        netPayablePaise: payrollDoc.netPayablePaise,
      },
      ipAddress,
      session,
    });

    return payrollDoc.toObject();
  });

  return savedPayroll;
}

async function listPayrolls({ month, workerId, status = 'all' } = {}) {
  const filter = {};
  if (month) filter.month = month;
  if (workerId) filter.workerId = workerId;
  if (status && status !== 'all') filter.status = status;

  return Payroll.find(filter)
    .populate('workerId', 'name employeeCode phone paymentDetails')
    .sort({ month: -1, createdAt: -1 })
    .lean();
}

async function getPayrollById(id) {
  const payroll = await Payroll.findById(id)
    .populate('workerId', 'name employeeCode phone address joiningDate paymentDetails')
    .lean();
  if (!payroll) {
    throw new ApiError(404, 'Payroll record not found.');
  }
  return payroll;
}

async function approvePayroll(id, actor, ipAddress = '') {
  const payroll = await Payroll.findById(id);
  if (!payroll) throw new ApiError(404, 'Payroll not found.');
  if (payroll.status === PAYROLL_STATUS.LOCKED) {
    throw new ApiError(409, 'Locked payroll cannot be approved.');
  }
  if (payroll.status === PAYROLL_STATUS.APPROVED) {
    return payroll.toObject();
  }

  payroll.status = PAYROLL_STATUS.APPROVED;
  payroll.approvedBy = actor.id;
  payroll.approvedAt = new Date();
  await payroll.save();

  await recordAudit({
    actor,
    action: 'PAYROLL_APPROVED',
    entityType: 'Payroll',
    entityId: String(payroll._id),
    after: { status: payroll.status },
    ipAddress,
  });

  return payroll.toObject();
}

async function lockPayroll(id, actor, ipAddress = '') {
  const payroll = await Payroll.findById(id);
  if (!payroll) throw new ApiError(404, 'Payroll not found.');
  if (payroll.status === PAYROLL_STATUS.LOCKED) {
    return payroll.toObject();
  }

  if (!payroll.approvedAt) {
    payroll.approvedBy = actor.id;
    payroll.approvedAt = new Date();
  }
  payroll.status = PAYROLL_STATUS.LOCKED;
  payroll.lockedBy = actor.id;
  payroll.lockedAt = new Date();
  await payroll.save();

  await recordAudit({
    actor,
    action: 'PAYROLL_LOCKED',
    entityType: 'Payroll',
    entityId: String(payroll._id),
    after: { status: payroll.status },
    ipAddress,
  });

  return payroll.toObject();
}

async function reopenPayroll(id, reason, actor, ipAddress = '') {
  const payroll = await Payroll.findById(id);
  if (!payroll) throw new ApiError(404, 'Payroll not found.');
  if (payroll.status === PAYROLL_STATUS.DRAFT) {
    return payroll.toObject();
  }

  const prevStatus = payroll.status;
  payroll.status = PAYROLL_STATUS.DRAFT;
  payroll.lockedBy = null;
  payroll.lockedAt = null;
  await payroll.save();

  await recordAudit({
    actor,
    action: 'PAYROLL_REOPENED',
    entityType: 'Payroll',
    entityId: String(payroll._id),
    before: { status: prevStatus },
    after: { status: PAYROLL_STATUS.DRAFT },
    reason,
    ipAddress,
  });

  return payroll.toObject();
}

module.exports = {
  calculatePayrollBreakdown,
  previewPayroll,
  generatePayroll,
  listPayrolls,
  getPayrollById,
  approvePayroll,
  lockPayroll,
  reopenPayroll,
};
