const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES, SALARY_TYPE, PAYMENT_MODE } = require('../config/constants');

const paymentDetailsSchema = new mongoose.Schema(
  {
    bankName: { type: String, trim: true, default: '' },
    accountNumber: { type: String, trim: true, default: '' },
    ifscCode: { type: String, trim: true, uppercase: true, default: '' },
    upiId: { type: String, trim: true, default: '' },
    preferredMode: {
      type: String,
      enum: Object.values(PAYMENT_MODE),
      default: PAYMENT_MODE.CASH,
    },
  },
  { _id: false }
);

const workerSchema = new mongoose.Schema(
  {
    employeeCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 30,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    joiningDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 60,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: [ROLES.WORKER],
      default: ROLES.WORKER,
      immutable: true,
    },
    monthlyBaseSalaryPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'monthlyBaseSalaryPaise must be an integer',
      },
    },
    salaryType: {
      type: String,
      enum: Object.values(SALARY_TYPE),
      default: SALARY_TYPE.FIXED_MONTHLY,
    },
    standardDailyHours: {
      type: Number,
      required: true,
      default: 10,
      min: 1,
      max: 24,
    },
    defaultCheckIn: {
      type: String,
      trim: true,
      default: '09:00',
      maxlength: 10,
    },
    defaultCheckOut: {
      type: String,
      trim: true,
      default: '19:00',
      maxlength: 10,
    },
    overtimeHourlyRatePaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'overtimeHourlyRatePaise must be an integer',
      },
    },
    mondayHourlyRatePaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'mondayHourlyRatePaise must be an integer',
      },
    },
    holidayHourlyRatePaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'holidayHourlyRatePaise must be an integer',
      },
    },
    countMondayWorkAsOvertime: {
      type: Boolean,
      default: false,
    },
    paymentDetails: {
      type: paymentDetailsSchema,
      default: () => ({}),
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    deactivatedAt: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

workerSchema.index({ name: 1 });
workerSchema.index({ isActive: 1, name: 1 });

workerSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

module.exports = mongoose.model('Worker', workerSchema);
