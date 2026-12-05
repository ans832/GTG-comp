const mongoose = require('mongoose');
const { PAYMENT_MODE } = require('../config/constants');

const salaryPaymentSchema = new mongoose.Schema(
  {
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      required: true,
      index: true,
    },
    payrollId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payroll',
      required: true,
      index: true,
    },
    month: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}$/,
      index: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      validate: {
        validator: (v) => Number.isInteger(v) && v !== 0,
        message: 'amountPaise must be a non-zero integer',
      },
    },
    method: {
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
    isOverpaymentAllowed: {
      type: Boolean,
      default: false,
    },
    isCorrection: {
      type: Boolean,
      default: false,
    },
    correctsPaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SalaryPayment',
      default: null,
    },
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

salaryPaymentSchema.index({ workerId: 1, month: 1, createdAt: -1 });

module.exports = mongoose.model('SalaryPayment', salaryPaymentSchema);
