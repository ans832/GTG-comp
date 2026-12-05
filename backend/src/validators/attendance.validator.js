const { z } = require('zod');
const { ATTENDANCE_STATUS } = require('../config/constants');

const objectIdRegex = /^[a-f\d]{24}$/i;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const markAttendanceSchema = z.object({
  workerId: z.string().regex(objectIdRegex, 'Invalid workerId'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  status: z.enum(Object.values(ATTENDANCE_STATUS)),
  checkIn: z
    .string()
    .trim()
    .refine((v) => v === '' || timeRegex.test(v), 'checkIn must be HH:mm')
    .optional()
    .default(''),
  checkOut: z
    .string()
    .trim()
    .refine((v) => v === '' || timeRegex.test(v), 'checkOut must be HH:mm')
    .optional()
    .default(''),
  actualHours: z.number().min(0).max(24).optional(),
  overtimeHoursOverride: z.number().min(0).max(24).optional(),
  overtimeHourlyRatePaiseOverride: z.number().int().min(0).optional(),
  mondayHourlyRatePaiseOverride: z.number().int().min(0).optional(),
  holidayHourlyRatePaiseOverride: z.number().int().min(0).optional(),
  notes: z.string().trim().max(500).optional().default(''),
});

const updateAttendanceSchema = z.object({
  status: z.enum(Object.values(ATTENDANCE_STATUS)).optional(),
  checkIn: z
    .string()
    .trim()
    .refine((v) => v === '' || timeRegex.test(v), 'checkIn must be HH:mm')
    .optional(),
  checkOut: z
    .string()
    .trim()
    .refine((v) => v === '' || timeRegex.test(v), 'checkOut must be HH:mm')
    .optional(),
  actualHours: z.number().min(0).max(24).optional(),
  overtimeHoursOverride: z.number().min(0).max(24).nullable().optional(),
  overtimeHourlyRatePaiseOverride: z.number().int().min(0).optional(),
  mondayHourlyRatePaiseOverride: z.number().int().min(0).optional(),
  holidayHourlyRatePaiseOverride: z.number().int().min(0).optional(),
  notes: z.string().trim().max(500).optional(),
});

const bulkMarkAttendanceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  entries: z
    .array(
      z.object({
        workerId: z.string().regex(objectIdRegex, 'Invalid workerId'),
        status: z.enum(Object.values(ATTENDANCE_STATUS)),
        checkIn: z
          .string()
          .trim()
          .refine((v) => v === '' || timeRegex.test(v), 'checkIn must be HH:mm')
          .optional()
          .default(''),
        checkOut: z
          .string()
          .trim()
          .refine((v) => v === '' || timeRegex.test(v), 'checkOut must be HH:mm')
          .optional()
          .default(''),
        actualHours: z.number().min(0).max(24).optional(),
        overtimeHoursOverride: z.number().min(0).max(24).optional(),
        notes: z.string().trim().max(500).optional().default(''),
      })
    )
    .min(1, 'At least one attendance entry is required')
    .max(500),
});

const dailyQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
});

const monthlyQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM'),
  workerId: z.string().regex(objectIdRegex, 'Invalid workerId').optional(),
});

const attendanceIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid attendance ID'),
});

module.exports = {
  markAttendanceSchema,
  updateAttendanceSchema,
  bulkMarkAttendanceSchema,
  dailyQuerySchema,
  monthlyQuerySchema,
  attendanceIdParamSchema,
};
