const mongoose = require('mongoose');

const partySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    contactPerson: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 20,
    },
    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    openingBalancePaise: {
      type: Number,
      required: true,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'openingBalancePaise must be an integer',
      },
    },
    totalSuppliedPaise: {
      type: Number,
      required: true,
      default: 0,
    },
    totalPaidPaise: {
      type: Number,
      required: true,
      default: 0,
    },
    outstandingBalancePaise: {
      type: Number,
      required: true,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

partySchema.index({ name: 1 });
partySchema.index({ isActive: 1, outstandingBalancePaise: -1 });

module.exports = mongoose.model('Party', partySchema);
