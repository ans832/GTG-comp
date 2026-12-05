const mongoose = require('mongoose');
const { PAYMENT_MODE } = require('../config/constants');

const salaryAdvanceSchema = new mongoose.Schema(
  {
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      required: true,
      index: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer',
      },
    },
    deductedPaise: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'deductedPaise must be an integer',
      },
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    month: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}$/,
      index: true,
    },
    paymentMode: {
      type: String,
      enum: Object.values(PAYMENT_MODE),
      required: true,
      default: PAYMENT_MODE.CASH,
    },
    reference: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['OPEN', 'PARTIALLY_DEDUCTED', 'DEDUCTED'],
      default: 'OPEN',
      index: true,
    },
    deductedInPayrolls: [
      {
        payrollId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payroll' },
        month: { type: String },
        amountPaise: { type: Number },
      },
    ],
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

salaryAdvanceSchema.virtual('remainingPaise').get(function remainingPaise() {
  return Math.max(0, this.amountPaise - this.deductedPaise);
});

salaryAdvanceSchema.set('toJSON', { virtuals: true });
salaryAdvanceSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('SalaryAdvance', salaryAdvanceSchema);
