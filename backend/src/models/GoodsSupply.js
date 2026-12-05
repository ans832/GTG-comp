const mongoose = require('mongoose');

const supplyItemSchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.001,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    ratePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'ratePaise must be an integer',
      },
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer',
      },
    },
  },
  { _id: false }
);

const goodsSupplySchema = new mongoose.Schema(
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
    challanNumber: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
      index: true,
    },
    items: {
      type: [supplyItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one goods item is required',
      },
    },
    totalAmountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'totalAmountPaise must be an integer',
      },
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

goodsSupplySchema.index({ partyId: 1, date: -1 });

module.exports = mongoose.model('GoodsSupply', goodsSupplySchema);
