const { z } = require('zod');
const { PAYMENT_MODE } = require('../config/constants');

const objectIdRegex = /^[a-f\d]{24}$/i;

const recordPaymentSchema = z.object({
  payrollId: z.string().regex(objectIdRegex, 'Invalid payrollId'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  amountPaise: z.number().int().min(1, 'Payment amount must be greater than zero'),
  method: z.enum(Object.values(PAYMENT_MODE)).default(PAYMENT_MODE.CASH),
  reference: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
  allowOverpayment: z.boolean().default(false),
});

const correctPaymentSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  adjustmentPaise: z
    .number()
    .int()
    .refine((v) => v !== 0, 'Adjustment amount cannot be zero'),
  method: z.enum(Object.values(PAYMENT_MODE)).default(PAYMENT_MODE.CASH),
  reference: z.string().trim().max(120).optional().default(''),
  reason: z.string().trim().min(3, 'Correction reason is required').max(500),
});

const listPaymentsQuerySchema = z.object({
  workerId: z.string().regex(objectIdRegex, 'Invalid workerId').optional(),
  payrollId: z.string().regex(objectIdRegex, 'Invalid payrollId').optional(),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
});

const paymentIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid payment ID'),
});

module.exports = {
  recordPaymentSchema,
  correctPaymentSchema,
  listPaymentsQuerySchema,
  paymentIdParamSchema,
};
