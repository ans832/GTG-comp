import { describe, it, expect } from 'vitest';
import { computeAttendanceMetrics } from '../src/services/attendance.service';
import { calculatePayrollBreakdown } from '../src/services/payroll.service';
import { ATTENDANCE_STATUS, SALARY_TYPE } from '../src/config/constants';

const baseWorker = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Ramesh Kumar',
  employeeCode: 'EMP001',
  salaryType: SALARY_TYPE.FIXED_MONTHLY,
  monthlyBaseSalaryPaise: 3000000, // 30,000 INR
  standardDailyHours: 8,
  overtimeHourlyRatePaise: 15000, // 150 INR/hr
  mondayHourlyRatePaise: 20000, // 200 INR/hr
  holidayHourlyRatePaise: 25000, // 250 INR/hr
  countMondayWorkAsOvertime: false,
};

describe('Attendance & Overtime Calculation Engine', () => {
  it('calculates regular hours and overtime as max(0, actual - standard)', () => {
    // 2026-12-01 is Tuesday
    const m = computeAttendanceMetrics({
      worker: baseWorker,
      date: '2026-12-01',
      status: ATTENDANCE_STATUS.PRESENT_FULL,
      actualHours: 10.5,
    });

    expect(m.isMonday).toBe(false);
    expect(m.regularHours).toBe(8);
    expect(m.overtimeHours).toBe(2.5);
    expect(m.overtimePayPaise).toBe(37500); // 2.5 * 150 INR = 375 INR
    expect(m.mondayPayPaise).toBe(0);
    expect(m.holidayPayPaise).toBe(0);
  });

  it('computes 0 extra hours for default 09:00-19:00 shift and +2h extra pay for 08:00-20:00 shift', () => {
    const tenHourWorker = { ...baseWorker, standardDailyHours: 10 };

    const normalShift = computeAttendanceMetrics({
      worker: tenHourWorker,
      date: '2026-12-01',
      status: ATTENDANCE_STATUS.PRESENT_FULL,
      checkIn: '09:00',
      checkOut: '19:00',
    });
    expect(normalShift.actualHours).toBe(10);
    expect(normalShift.overtimeHours).toBe(0);
    expect(normalShift.overtimePayPaise).toBe(0);

    const extendedShift = computeAttendanceMetrics({
      worker: tenHourWorker,
      date: '2026-12-01',
      status: ATTENDANCE_STATUS.PRESENT_FULL,
      checkIn: '08:00',
      checkOut: '20:00',
    });
    expect(extendedShift.actualHours).toBe(12);
    expect(extendedShift.overtimeHours).toBe(2);
    expect(extendedShift.overtimePayPaise).toBe(30000); // 2 * 150 INR = 300 INR
  });

  it('rejects marking Monday (automatic paid weekly off) as Absent', () => {
    // 2026-12-07 is Monday
    expect(() =>
      computeAttendanceMetrics({
        worker: baseWorker,
        date: '2026-12-07',
        status: ATTENDANCE_STATUS.ABSENT,
      })
    ).toThrow(/Monday is an automatic paid weekly off/);
  });

  it('pays Monday working hours at Monday rate without double-counting ordinary overtime', () => {
    // 2026-12-07 is Monday
    const m = computeAttendanceMetrics({
      worker: baseWorker,
      date: '2026-12-07',
      status: ATTENDANCE_STATUS.WEEKLY_OFF,
      actualHours: 6,
    });

    expect(m.isMonday).toBe(true);
    expect(m.mondayWorkedHours).toBe(6);
    expect(m.mondayPayPaise).toBe(120000); // 6 * 200 INR = 1,200 INR
    expect(m.overtimeHours).toBe(0);
    expect(m.overtimePayPaise).toBe(0);
  });

  it('calculates paid holiday working pay without double-counting overtime', () => {
    // 2026-12-25 is Friday
    const holiday = { _id: 'h1', date: '2026-12-25', name: 'Christmas', isPaid: true };
    const m = computeAttendanceMetrics({
      worker: baseWorker,
      date: '2026-12-25',
      status: ATTENDANCE_STATUS.HOLIDAY,
      actualHours: 5,
      holiday,
    });

    expect(m.isHoliday).toBe(true);
    expect(m.isPaidHoliday).toBe(true);
    expect(m.holidayWorkedHours).toBe(5);
    expect(m.holidayPayPaise).toBe(125000); // 5 * 250 INR = 1,250 INR
    expect(m.overtimeHours).toBe(0);
  });
});

describe('Monthly Payroll Calculation Engine', () => {
  it('does not deduct Mondays or paid holidays in FIXED_MONTHLY salary, but deducts half days and absents', () => {
    // November 2026 has 30 days (daily rate = 30000 / 30 = 1000 INR = 100000 paise)
    // Mondays in Nov 2026: 2, 9, 16, 23, 30 (5 Mondays = 5 weekly offs)
    const holidays = [
      { date: '2026-11-10', name: 'Festival', isPaid: true },
      { date: '2026-11-12', name: 'Local Unpaid', isPaid: false },
    ];
    const attendanceRecords = [
      { date: '2026-11-01', status: ATTENDANCE_STATUS.PRESENT_FULL },
      { date: '2026-11-03', status: ATTENDANCE_STATUS.ABSENT }, // -1 day
      { date: '2026-11-04', status: ATTENDANCE_STATUS.HALF_DAY }, // -0.5 day
      {
        date: '2026-11-05',
        status: ATTENDANCE_STATUS.PRESENT_FULL,
        overtimeHours: 2,
        overtimePayPaise: 30000,
      },
      {
        date: '2026-11-09', // Monday
        status: ATTENDANCE_STATUS.WEEKLY_OFF,
        mondayWorkedHours: 4,
        mondayPayPaise: 80000,
      },
    ];

    const result = calculatePayrollBreakdown({
      worker: baseWorker,
      month: '2026-11',
      attendanceRecords,
      holidays,
      bonusesPaise: 50000,
      deductionsPaise: 10000,
      advancesDeductedPaise: 200000,
    });

    // Unpaid equivalent = 1 (absent) + 1 (unpaid holiday) + 0.5 (half day) = 2.5 days
    // Base earned = 30,00,000 - 2.5 * 1,00,000 = 27,50,000 paise
    expect(result.attendanceSummary.weeklyOffDays).toBe(5);
    expect(result.attendanceSummary.paidHolidayDays).toBe(1);
    expect(result.attendanceSummary.unpaidHolidayDays).toBe(1);
    expect(result.baseEarnedPaise).toBe(2750000);
    expect(result.overtimeEarningsPaise).toBe(30000);
    expect(result.mondayEarningsPaise).toBe(80000);
    // Gross = 27,50,000 + 30,000 + 80,000 + 50,000 = 29,10,000
    expect(result.grossEarningsPaise).toBe(2910000);
    // Net = 29,10,000 - 10,000 - 2,00,000 = 27,00,000
    expect(result.netPayablePaise).toBe(2700000);
  });

  it('computes ATTENDANCE_BASED salary from paid days including weekly offs and paid holidays', () => {
    const attWorker = { ...baseWorker, salaryType: SALARY_TYPE.ATTENDANCE_BASED };
    // Nov 2026 has 30 days, 5 Mondays (5 weekly offs) + 10 present days + 1 half day = 15.5 paid days
    const attendanceRecords = Array.from({ length: 10 }, (_, idx) => ({
      date: `2026-11-${String(idx + 17).padStart(2, '0')}`,
      status: ATTENDANCE_STATUS.PRESENT_FULL,
    }));
    // Note: 2026-11-23 is Monday! Let's use non-Mondays for clean 10 present days:
    const nonMondayDates = [
      '2026-11-01', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07',
      '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14',
    ].map((date) => ({ date, status: ATTENDANCE_STATUS.PRESENT_FULL }));

    nonMondayDates.push({ date: '2026-11-18', status: ATTENDANCE_STATUS.HALF_DAY });

    const result = calculatePayrollBreakdown({
      worker: attWorker,
      month: '2026-11',
      attendanceRecords: nonMondayDates,
      holidays: [],
    });

    // 10 present + 5 Mondays + 0.5 half day = 15.5 paid days -> 15.5 * 100000 = 15,50,000 paise
    expect(result.attendanceSummary.paidDays).toBe(15.5);
    expect(result.baseEarnedPaise).toBe(1550000);
  });

  it('does not count future Mondays after asOfDate when generating mid-month payroll', () => {
    // Dec 2026 Mondays: 7, 14, 21, 28. As of 2026-12-05, 0 Mondays have occurred yet.
    const result = calculatePayrollBreakdown({
      worker: { ...baseWorker, salaryType: SALARY_TYPE.ATTENDANCE_BASED },
      month: '2026-12',
      attendanceRecords: [{ date: '2026-12-02', status: ATTENDANCE_STATUS.PRESENT_FULL }],
      holidays: [],
      asOfDate: '2026-12-05',
    });

    expect(result.attendanceSummary.weeklyOffDays).toBe(0);
    expect(result.attendanceSummary.paidDays).toBe(1);
  });
});
