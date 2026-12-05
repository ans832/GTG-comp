const mongoose = require('mongoose');
const { ATTENDANCE_STATUS } = require('../config/constants');

const attendanceSchema = new mongoose.Schema(
  {
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    month: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}$/,
    },
    status: {
      type: String,
      enum: Object.values(ATTENDANCE_STATUS),
      required: true,
    },
    checkIn: {
      type: String,
      trim: true,
      default: '',
      maxlength: 10,
    },
    checkOut: {
      type: String,
      trim: true,
      default: '',
      maxlength: 10,
    },
    actualHours: {
      type: Number,
      default: 0,
      min: 0,
      max: 24,
    },
    regularHours: {
      type: Number,
      default: 0,
      min: 0,
      max: 24,
    },
    overtimeHours: {
      type: Number,
      default: 0,
      min: 0,
      max: 24,
    },
    mondayWorkedHours: {
      type: Number,
      default: 0,
      min: 0,
      max: 24,
    },
    holidayWorkedHours: {
      type: Number,
      default: 0,
      min: 0,
      max: 24,
    },
    isMonday: {
      type: Boolean,
      default: false,
    },
    isHoliday: {
      type: Boolean,
      default: false,
    },
    holidayId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Holiday',
      default: null,
    },
    isPaidHoliday: {
      type: Boolean,
      default: false,
    },
    overtimeHourlyRatePaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    mondayHourlyRatePaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    holidayHourlyRatePaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    overtimePayPaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    mondayPayPaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    holidayPayPaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    isOvertimeOverridden: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

attendanceSchema.index({ workerId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });
attendanceSchema.index({ workerId: 1, month: 1 });
attendanceSchema.index({ month: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
