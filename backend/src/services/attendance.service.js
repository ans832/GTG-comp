const Attendance = require('../models/Attendance');
const Worker = require('../models/Worker');
const Holiday = require('../models/Holiday');
const Payroll = require('../models/Payroll');
const AuditLog = require('../models/AuditLog');
const { ATTENDANCE_STATUS, PAYROLL_STATUS } = require('../config/constants');
const ApiError = require('../utils/ApiError');
const { roundPaise } = require('../utils/money');
const {
  isMondayIST,
  getMonthBoundsIST,
  getAllDatesInMonth,
} = require('../utils/timezone');
const { recordAudit } = require('./audit.service');

function calculateHoursFromTimes(checkIn, checkOut) {
  if (!checkIn || !checkOut) return null;
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  let startMins = inH * 60 + inM;
  let endMins = outH * 60 + outM;
  if (endMins < startMins) {
    endMins += 24 * 60;
  }
  return Number(((endMins - startMins) / 60).toFixed(2));
}

/**
 * Pure, deterministic attendance & overtime metric computation.
 * Prevents double counting between Monday/Holiday work and ordinary overtime.
 */
function computeAttendanceMetrics({
  worker,
  date,
  status,
  checkIn = '',
  checkOut = '',
  actualHours: inputActualHours,
  holiday = null,
  overtimeHoursOverride = null,
  overtimeHourlyRatePaiseOverride = null,
  mondayHourlyRatePaiseOverride = null,
  holidayHourlyRatePaiseOverride = null,
}) {
  const isMonday = isMondayIST(date);
  const isHoliday = Boolean(holiday);
  const isPaidHoliday = Boolean(holiday?.isPaid);
  const standardDailyHours = Number(worker.standardDailyHours || 8);

  if (isMonday && (status === ATTENDANCE_STATUS.ABSENT || status === ATTENDANCE_STATUS.UNPAID_LEAVE)) {
    throw new ApiError(
      400,
      'Monday is an automatic paid weekly off and cannot be marked Absent or Unpaid Leave.'
    );
  }

  const overtimeHourlyRatePaise =
    overtimeHourlyRatePaiseOverride !== null && overtimeHourlyRatePaiseOverride !== undefined
      ? overtimeHourlyRatePaiseOverride
      : Number(worker.overtimeHourlyRatePaise || 0);

  const mondayHourlyRatePaise =
    mondayHourlyRatePaiseOverride !== null && mondayHourlyRatePaiseOverride !== undefined
      ? mondayHourlyRatePaiseOverride
      : Number(worker.mondayHourlyRatePaise || 0);

  const holidayHourlyRatePaise =
    holidayHourlyRatePaiseOverride !== null && holidayHourlyRatePaiseOverride !== undefined
      ? holidayHourlyRatePaiseOverride
      : Number(worker.holidayHourlyRatePaise || 0);

  const derivedFromTimes = calculateHoursFromTimes(checkIn, checkOut);
  let actualHours =
    inputActualHours !== undefined && inputActualHours !== null
      ? Number(inputActualHours)
      : derivedFromTimes !== null
      ? derivedFromTimes
      : 0;

  let regularHours = 0;
  let overtimeHours = 0;
  let mondayWorkedHours = 0;
  let holidayWorkedHours = 0;
  let isOvertimeOverridden = false;

  if (status === ATTENDANCE_STATUS.ABSENT || status === ATTENDANCE_STATUS.UNPAID_LEAVE) {
    actualHours = 0;
  } else if (status === ATTENDANCE_STATUS.PAID_LEAVE) {
    actualHours = 0;
    regularHours = standardDailyHours;
  } else if (isMonday) {
    // Monday is paid weekly off. Any hours worked on Monday are paid at Monday hourly rate.
    mondayWorkedHours = actualHours;
    if (overtimeHoursOverride !== null && overtimeHoursOverride !== undefined) {
      overtimeHours = Number(overtimeHoursOverride);
      isOvertimeOverridden = true;
    } else if (worker.countMondayWorkAsOvertime && actualHours > 0) {
      overtimeHours = actualHours;
    }
  } else if (isHoliday || status === ATTENDANCE_STATUS.HOLIDAY) {
    // Holiday: paid holiday counts as paid time; any hours worked are paid at holiday hourly rate.
    holidayWorkedHours = actualHours;
    if (isPaidHoliday) {
      regularHours = standardDailyHours;
    }
    if (overtimeHoursOverride !== null && overtimeHoursOverride !== undefined) {
      overtimeHours = Number(overtimeHoursOverride);
      isOvertimeOverridden = true;
    }
  } else if (status === ATTENDANCE_STATUS.WEEKLY_OFF) {
    // Explicit weekly off on non-Monday (if admin overrides)
    actualHours = 0;
  } else if (status === ATTENDANCE_STATUS.PRESENT_FULL) {
    if (actualHours === 0 && inputActualHours === undefined && derivedFromTimes === null) {
      actualHours = standardDailyHours;
    }
    regularHours = Math.min(actualHours, standardDailyHours);
    if (overtimeHoursOverride !== null && overtimeHoursOverride !== undefined) {
      overtimeHours = Number(overtimeHoursOverride);
      isOvertimeOverridden = true;
    } else {
      overtimeHours = Math.max(0, Number((actualHours - standardDailyHours).toFixed(2)));
    }
  } else if (status === ATTENDANCE_STATUS.HALF_DAY) {
    const halfHours = Number((standardDailyHours / 2).toFixed(2));
    if (actualHours === 0 && inputActualHours === undefined && derivedFromTimes === null) {
      actualHours = halfHours;
    }
    regularHours = Math.min(actualHours, halfHours);
    if (overtimeHoursOverride !== null && overtimeHoursOverride !== undefined) {
      overtimeHours = Number(overtimeHoursOverride);
      isOvertimeOverridden = true;
    }
  }

  const overtimePayPaise = roundPaise(overtimeHours * overtimeHourlyRatePaise);
  const mondayPayPaise = roundPaise(mondayWorkedHours * mondayHourlyRatePaise);
  const holidayPayPaise = roundPaise(holidayWorkedHours * holidayHourlyRatePaise);

  return {
    isMonday,
    isHoliday,
    holidayId: holiday?._id || null,
    isPaidHoliday,
    actualHours: Number(actualHours.toFixed(2)),
    regularHours: Number(regularHours.toFixed(2)),
    overtimeHours: Number(overtimeHours.toFixed(2)),
    mondayWorkedHours: Number(mondayWorkedHours.toFixed(2)),
    holidayWorkedHours: Number(holidayWorkedHours.toFixed(2)),
    overtimeHourlyRatePaise,
    mondayHourlyRatePaise,
    holidayHourlyRatePaise,
    overtimePayPaise,
    mondayPayPaise,
    holidayPayPaise,
    isOvertimeOverridden,
  };
}

async function getDailyAttendance(date) {
  const [workers, records, holiday] = await Promise.all([
    Worker.find({ isActive: true }).sort({ name: 1 }).lean(),
    Attendance.find({ date }).lean(),
    Holiday.findOne({ date }).lean(),
  ]);

  const recordByWorker = new Map(records.map((r) => [String(r.workerId), r]));
  const isMonday = isMondayIST(date);

  const rows = workers.map((worker) => {
    const existing = recordByWorker.get(String(worker._id)) || null;
    let defaultStatus = null;
    if (!existing) {
      if (isMonday) defaultStatus = ATTENDANCE_STATUS.WEEKLY_OFF;
      else if (holiday) defaultStatus = ATTENDANCE_STATUS.HOLIDAY;
    }

    return {
      worker: {
        _id: worker._id,
        employeeCode: worker.employeeCode,
        name: worker.name,
        standardDailyHours: worker.standardDailyHours,
        defaultCheckIn: worker.defaultCheckIn || '09:00',
        defaultCheckOut: worker.defaultCheckOut || '19:00',
        overtimeHourlyRatePaise: worker.overtimeHourlyRatePaise,
        mondayHourlyRatePaise: worker.mondayHourlyRatePaise,
        holidayHourlyRatePaise: worker.holidayHourlyRatePaise,
      },
      attendance: existing,
      suggestedStatus: existing ? existing.status : defaultStatus,
    };
  });

  return {
    date,
    month: date.slice(0, 7),
    isMonday,
    holiday,
    rows,
  };
}

async function ensurePayrollNotLocked(workerId, month) {
  const locked = await Payroll.findOne({ workerId, month, status: PAYROLL_STATUS.LOCKED }).lean();
  if (locked) {
    throw new ApiError(
      409,
      `Payroll for ${month} is locked. Reopen payroll before modifying attendance.`
    );
  }
}

async function markAttendance(data, actor, ipAddress = '') {
  const worker = await Worker.findById(data.workerId).lean();
  if (!worker) {
    throw new ApiError(404, 'Worker not found.');
  }

  await ensurePayrollNotLocked(data.workerId, data.date.slice(0, 7));

  const existing = await Attendance.findOne({ workerId: data.workerId, date: data.date }).lean();
  if (existing) {
    throw new ApiError(
      409,
      `Attendance already recorded for ${worker.name} on ${data.date}. Please edit the existing record.`
    );
  }

  const holiday = await Holiday.findOne({ date: data.date }).lean();
  const metrics = computeAttendanceMetrics({
    worker,
    date: data.date,
    status: data.status,
    checkIn: data.checkIn,
    checkOut: data.checkOut,
    actualHours: data.actualHours,
    holiday,
    overtimeHoursOverride: data.overtimeHoursOverride,
    overtimeHourlyRatePaiseOverride: data.overtimeHourlyRatePaiseOverride,
    mondayHourlyRatePaiseOverride: data.mondayHourlyRatePaiseOverride,
    holidayHourlyRatePaiseOverride: data.holidayHourlyRatePaiseOverride,
  });

  const attendance = await Attendance.create({
    workerId: data.workerId,
    date: data.date,
    month: data.date.slice(0, 7),
    status: data.status,
    checkIn: data.checkIn || '',
    checkOut: data.checkOut || '',
    ...metrics,
    notes: data.notes || '',
    markedBy: actor.id,
    updatedBy: actor.id,
  });

  await recordAudit({
    actor,
    action: 'ATTENDANCE_MARKED',
    entityType: 'Attendance',
    entityId: String(attendance._id),
    after: {
      workerId: String(attendance.workerId),
      date: attendance.date,
      status: attendance.status,
      actualHours: attendance.actualHours,
      overtimeHours: attendance.overtimeHours,
    },
    ipAddress,
  });

  return attendance.toObject();
}

async function updateAttendance(id, data, actor, ipAddress = '') {
  const attendance = await Attendance.findById(id);
  if (!attendance) {
    throw new ApiError(404, 'Attendance record not found.');
  }

  await ensurePayrollNotLocked(attendance.workerId, attendance.month);

  const worker = await Worker.findById(attendance.workerId).lean();
  if (!worker) {
    throw new ApiError(404, 'Associated worker not found.');
  }

  const before = {
    status: attendance.status,
    checkIn: attendance.checkIn,
    checkOut: attendance.checkOut,
    actualHours: attendance.actualHours,
    overtimeHours: attendance.overtimeHours,
    overtimePayPaise: attendance.overtimePayPaise,
    mondayPayPaise: attendance.mondayPayPaise,
    holidayPayPaise: attendance.holidayPayPaise,
    notes: attendance.notes,
  };

  const holiday = await Holiday.findOne({ date: attendance.date }).lean();
  const nextStatus = data.status ?? attendance.status;
  const nextCheckIn = data.checkIn !== undefined ? data.checkIn : attendance.checkIn;
  const nextCheckOut = data.checkOut !== undefined ? data.checkOut : attendance.checkOut;

  let nextActualHours = data.actualHours;
  if (
    nextActualHours === undefined &&
    data.checkIn === undefined &&
    data.checkOut === undefined &&
    nextStatus === attendance.status
  ) {
    nextActualHours = attendance.actualHours;
  }

  const nextOvertimeOverride =
    data.overtimeHoursOverride === null
      ? null
      : data.overtimeHoursOverride !== undefined
      ? data.overtimeHoursOverride
      : attendance.isOvertimeOverridden
      ? attendance.overtimeHours
      : null;

  const metrics = computeAttendanceMetrics({
    worker,
    date: attendance.date,
    status: nextStatus,
    checkIn: nextCheckIn,
    checkOut: nextCheckOut,
    actualHours: nextActualHours,
    holiday,
    overtimeHoursOverride: nextOvertimeOverride,
    overtimeHourlyRatePaiseOverride: data.overtimeHourlyRatePaiseOverride,
    mondayHourlyRatePaiseOverride: data.mondayHourlyRatePaiseOverride,
    holidayHourlyRatePaiseOverride: data.holidayHourlyRatePaiseOverride,
  });

  attendance.status = nextStatus;
  attendance.checkIn = nextCheckIn;
  attendance.checkOut = nextCheckOut;
  if (data.notes !== undefined) attendance.notes = data.notes;
  Object.assign(attendance, metrics);
  attendance.updatedBy = actor.id;

  await attendance.save();

  await recordAudit({
    actor,
    action: 'ATTENDANCE_UPDATED',
    entityType: 'Attendance',
    entityId: String(attendance._id),
    before,
    after: {
      status: attendance.status,
      checkIn: attendance.checkIn,
      checkOut: attendance.checkOut,
      actualHours: attendance.actualHours,
      overtimeHours: attendance.overtimeHours,
      overtimePayPaise: attendance.overtimePayPaise,
      mondayPayPaise: attendance.mondayPayPaise,
      holidayPayPaise: attendance.holidayPayPaise,
      notes: attendance.notes,
    },
    reason: data.notes || '',
    ipAddress,
  });

  return attendance.toObject();
}

async function bulkMarkAttendance({ date, entries }, actor, ipAddress = '') {
  const month = date.slice(0, 7);
  const holiday = await Holiday.findOne({ date }).lean();
  const workerIds = entries.map((e) => e.workerId);
  const lockedPayrolls = await Payroll.find({
    workerId: { $in: workerIds },
    month,
    status: PAYROLL_STATUS.LOCKED,
  }).lean();
  if (lockedPayrolls.length > 0) {
    throw new ApiError(
      409,
      `Payroll for ${month} is locked for one or more selected workers. Reopen payroll before modifying attendance.`
    );
  }
  const workers = await Worker.find({ _id: { $in: workerIds } }).lean();
  const workerMap = new Map(workers.map((w) => [String(w._id), w]));

  const existingRecords = await Attendance.find({ date, workerId: { $in: workerIds } });
  const existingMap = new Map(existingRecords.map((r) => [String(r.workerId), r]));

  const results = [];
  for (const entry of entries) {
    const worker = workerMap.get(entry.workerId);
    if (!worker) {
      throw new ApiError(404, `Worker not found: ${entry.workerId}`);
    }

    const metrics = computeAttendanceMetrics({
      worker,
      date,
      status: entry.status,
      checkIn: entry.checkIn || '',
      checkOut: entry.checkOut || '',
      actualHours: entry.actualHours,
      holiday,
      overtimeHoursOverride: entry.overtimeHoursOverride,
    });

    const existing = existingMap.get(entry.workerId);
    if (existing) {
      const before = { status: existing.status, actualHours: existing.actualHours };
      existing.status = entry.status;
      existing.checkIn = entry.checkIn || '';
      existing.checkOut = entry.checkOut || '';
      existing.notes = entry.notes ?? existing.notes;
      Object.assign(existing, metrics);
      existing.updatedBy = actor.id;
      await existing.save();

      await recordAudit({
        actor,
        action: 'ATTENDANCE_BULK_UPDATED',
        entityType: 'Attendance',
        entityId: String(existing._id),
        before,
        after: { status: existing.status, actualHours: existing.actualHours },
        ipAddress,
      });
      results.push(existing.toObject());
    } else {
      const created = await Attendance.create({
        workerId: entry.workerId,
        date,
        month: date.slice(0, 7),
        status: entry.status,
        checkIn: entry.checkIn || '',
        checkOut: entry.checkOut || '',
        ...metrics,
        notes: entry.notes || '',
        markedBy: actor.id,
        updatedBy: actor.id,
      });

      await recordAudit({
        actor,
        action: 'ATTENDANCE_BULK_MARKED',
        entityType: 'Attendance',
        entityId: String(created._id),
        after: { workerId: entry.workerId, date, status: created.status },
        ipAddress,
      });
      results.push(created.toObject());
    }
  }

  return results;
}

async function getMonthlyAttendance({ month, workerId }) {
  const { year, month: m } = getMonthBoundsIST(month);
  const dates = getAllDatesInMonth(year, m);

  const [holidays, attendanceDocs, worker] = await Promise.all([
    Holiday.find({ month }).lean(),
    Attendance.find(workerId ? { month, workerId } : { month }).sort({ date: 1 }).lean(),
    workerId ? Worker.findById(workerId).lean() : null,
  ]);

  if (workerId && !worker) {
    throw new ApiError(404, 'Worker not found.');
  }

  const holidayMap = new Map(holidays.map((h) => [h.date, h]));

  if (workerId) {
    const recordMap = new Map(attendanceDocs.map((a) => [a.date, a]));
    const calendar = dates.map((date) => {
      const isMonday = isMondayIST(date);
      const holiday = holidayMap.get(date) || null;
      const record = recordMap.get(date) || null;

      let effectiveStatus = record?.status || null;
      if (!effectiveStatus) {
        if (isMonday) effectiveStatus = ATTENDANCE_STATUS.WEEKLY_OFF;
        else if (holiday) effectiveStatus = ATTENDANCE_STATUS.HOLIDAY;
      }

      return {
        date,
        isMonday,
        holiday,
        record,
        effectiveStatus,
      };
    });

    return { month, worker, calendar };
  }

  return {
    month,
    holidays,
    records: attendanceDocs,
  };
}

async function getAttendanceAuditHistory(attendanceId) {
  return AuditLog.find({ entityType: 'Attendance', entityId: String(attendanceId) })
    .sort({ createdAt: -1 })
    .lean();
}

async function unmarkAttendance(id, actor, ipAddress = '') {
  const attendance = await Attendance.findById(id);
  if (!attendance) {
    throw new ApiError(404, 'Attendance record not found.');
  }

  await ensurePayrollNotLocked(attendance.workerId, attendance.month);

  const before = {
    workerId: String(attendance.workerId),
    date: attendance.date,
    status: attendance.status,
    actualHours: attendance.actualHours,
  };

  await attendance.deleteOne();

  await recordAudit({
    actor,
    action: 'ATTENDANCE_UNMARKED',
    entityType: 'Attendance',
    entityId: String(id),
    before,
    ipAddress,
  });
}

module.exports = {
  computeAttendanceMetrics,
  getDailyAttendance,
  markAttendance,
  updateAttendance,
  unmarkAttendance,
  bulkMarkAttendance,
  getMonthlyAttendance,
  getAttendanceAuditHistory,
};
