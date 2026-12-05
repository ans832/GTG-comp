const { z } = require('zod');
const { SALARY_TYPE, PAYMENT_MODE } = require('../config/constants');

const objectIdRegex = /^[a-f\d]{24}$/i;

const paymentDetailsSchema = z
  .object({
    bankName: z.string().trim().max(120).optional().default(''),
    accountNumber: z.string().trim().max(40).optional().default(''),
    ifscCode: z.string().trim().max(20).optional().default(''),
    upiId: z.string().trim().max(100).optional().default(''),
    preferredMode: z.enum(Object.values(PAYMENT_MODE)).optional().default(PAYMENT_MODE.CASH),
  })
  .optional()
  .default({});

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const createWorkerSchema = z.object({
  employeeCode: z.string().trim().min(1, 'Employee code is required').max(30),
  name: z.string().trim().min(1, 'Name is required').max(120),
  phone: z.string().trim().min(5, 'Phone number is required').max(20),
  address: z.string().trim().max(500).optional().default(''),
  joiningDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Joining date must be in YYYY-MM-DD format'),
  username: z.string().trim().min(3, 'Username must be at least 3 characters').max(60),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  monthlyBaseSalaryPaise: z.number().int().min(0, 'Monthly base salary cannot be negative'),
  salaryType: z.enum(Object.values(SALARY_TYPE)).default(SALARY_TYPE.FIXED_MONTHLY),
  standardDailyHours: z.number().min(1).max(24).default(10),
  defaultCheckIn: z.string().regex(timeRegex, 'Default check-in must be HH:mm').default('09:00'),
  defaultCheckOut: z.string().regex(timeRegex, 'Default check-out must be HH:mm').default('19:00'),
  overtimeHourlyRatePaise: z.number().int().min(0).default(0),
  mondayHourlyRatePaise: z.number().int().min(0).default(0),
  holidayHourlyRatePaise: z.number().int().min(0).default(0),
  countMondayWorkAsOvertime: z.boolean().default(false),
  paymentDetails: paymentDetailsSchema,
});

const updateWorkerSchema = z.object({
  employeeCode: z.string().trim().min(1).max(30).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().min(5).max(20).optional(),
  address: z.string().trim().max(500).optional(),
  joiningDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Joining date must be in YYYY-MM-DD format')
    .optional(),
  username: z.string().trim().min(3).max(60).optional(),
  monthlyBaseSalaryPaise: z.number().int().min(0).optional(),
  salaryType: z.enum(Object.values(SALARY_TYPE)).optional(),
  standardDailyHours: z.number().min(1).max(24).optional(),
  defaultCheckIn: z.string().regex(timeRegex, 'Default check-in must be HH:mm').optional(),
  defaultCheckOut: z.string().regex(timeRegex, 'Default check-out must be HH:mm').optional(),
  overtimeHourlyRatePaise: z.number().int().min(0).optional(),
  mondayHourlyRatePaise: z.number().int().min(0).optional(),
  holidayHourlyRatePaise: z.number().int().min(0).optional(),
  countMondayWorkAsOvertime: z.boolean().optional(),
  paymentDetails: paymentDetailsSchema.optional(),
});

const resetPasswordSchema = z.object({
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(128),
});

const toggleStatusSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().trim().max(500).optional().default(''),
});

const listWorkersQuerySchema = z.object({
  search: z.string().trim().optional().default(''),
  status: z.enum(['active', 'inactive', 'all']).optional().default('active'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(200).optional().default(50),
});

const workerIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid worker ID'),
});

module.exports = {
  createWorkerSchema,
  updateWorkerSchema,
  resetPasswordSchema,
  toggleStatusSchema,
  listWorkersQuerySchema,
  workerIdParamSchema,
};
