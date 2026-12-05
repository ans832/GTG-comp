const mongoose = require('mongoose');
const { PAYROLL_STATUS, SALARY_TYPE } = require('../config/constants');

const payrollSchema = new mongoose.Schema(
  {
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      required: true,
    },
    month: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}$/,
    },
    coveredFromDate: {
      type: String,
      default: '',
    },
    coveredToDate: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: Object.values(PAYROLL_STATUS),
      default: PAYROLL_STATUS.DRAFT,
      index: true,
    },
    rateSnapshot: {
      workerName: String,
      employeeCode: String,
      salaryType: { type: String, enum: Object.values(SALARY_TYPE) },
      monthlyBaseSalaryPaise: Number,
      standardDailyHours: Number,
      overtimeHourlyRatePaise: Number,
      mondayHourlyRatePaise: Number,
      holidayHourlyRatePaise: Number,
      daysInMonth: Number,
    },
    attendanceSummary: {
      presentFullDays: { type: Number, default: 0 },
      halfDays: { type: Number, default: 0 },
      unpaidDays: { type: Number, default: 0 },
      paidLeaveDays: { type: Number, default: 0 },
      weeklyOffDays: { type: Number, default: 0 },
      paidHolidayDays: { type: Number, default: 0 },
      unpaidHolidayDays: { type: Number, default: 0 },
      paidDays: { type: Number, default: 0 },
      overtimeHours: { type: Number, default: 0 },
      mondayHours: { type: Number, default: 0 },
      holidayHours: { type: Number, default: 0 },
    },
    baseSalaryPaise: { type: Number, required: true, default: 0 },
    baseEarnedPaise: { type: Number, required: true, default: 0 },
    overtimeEarningsPaise: { type: Number, required: true, default: 0 },
    mondayEarningsPaise: { type: Number, required: true, default: 0 },
    holidayEarningsPaise: { type: Number, required: true, default: 0 },
    bonusesPaise: { type: Number, required: true, default: 0, min: 0 },
    deductionsPaise: { type: Number, required: true, default: 0, min: 0 },
    advancesDeductedPaise: { type: Number, required: true, default: 0, min: 0 },
    advanceAllocations: [
      {
        advanceId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalaryAdvance' },
        amountPaise: { type: Number },
      },
    ],
    grossEarningsPaise: { type: Number, required: true, default: 0 },
    previousMonthBalancePaise: { type: Number, required: true, default: 0 },
    netPayablePaise: { type: Number, required: true, default: 0 },
    totalPaidPaise: { type: Number, required: true, default: 0 },
    remainingBalancePaise: { type: Number, required: true, default: 0 },
    closingBalancePaise: { type: Number, required: true, default: 0 },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    approvedAt: { type: Date, default: null },
    lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    lockedAt: { type: Date, default: null },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  {
    timestamps: true,
  }
);

payrollSchema.index({ workerId: 1, month: 1 }, { unique: true });
payrollSchema.index({ month: 1, status: 1 });

module.exports = mongoose.model('Payroll', payrollSchema);
