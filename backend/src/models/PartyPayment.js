const mongoose = require('mongoose');
const { PAYMENT_MODE } = require('../config/constants');

const partyPaymentSchema = new mongoose.Schema(
  {
    partyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Party',
      required: true,
      index: true,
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
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer',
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

partyPaymentSchema.index({ partyId: 1, date: -1 });

module.exports = mongoose.model('PartyPayment', partyPaymentSchema);
