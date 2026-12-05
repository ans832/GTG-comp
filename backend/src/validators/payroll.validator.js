const { z } = require('zod');

const objectIdRegex = /^[a-f\d]{24}$/i;

const previewPayrollQuerySchema = z.object({
  workerId: z.string().regex(objectIdRegex, 'Invalid workerId'),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM'),
});

const generatePayrollSchema = z.object({
  workerId: z.string().regex(objectIdRegex, 'Invalid workerId'),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM'),
  bonusesPaise: z.number().int().min(0).default(0),
  deductionsPaise: z.number().int().min(0).default(0),
  deductAdvances: z.boolean().default(true),
  maxAdvanceDeductionPaise: z.number().int().min(0).optional(),
  notes: z.string().trim().max(500).optional().default(''),
});

const listPayrollQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM').optional(),
  workerId: z.string().regex(objectIdRegex, 'Invalid workerId').optional(),
  status: z.enum(['DRAFT', 'APPROVED', 'LOCKED', 'all']).optional().default('all'),
});

const payrollIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid payroll ID'),
});

const reopenPayrollSchema = z.object({
  reason: z.string().trim().min(3, 'A reason is required to reopen payroll').max(500),
});

module.exports = {
  previewPayrollQuerySchema,
  generatePayrollSchema,
  listPayrollQuerySchema,
  payrollIdParamSchema,
  reopenPayrollSchema,
};
