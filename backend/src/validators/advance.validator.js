const { z } = require('zod');
const { PAYMENT_MODE } = require('../config/constants');

const objectIdRegex = /^[a-f\d]{24}$/i;

const createAdvanceSchema = z.object({
  workerId: z.string().regex(objectIdRegex, 'Invalid workerId'),
  amountPaise: z.number().int().min(1, 'Advance amount must be greater than zero'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  paymentMode: z.enum(Object.values(PAYMENT_MODE)).default(PAYMENT_MODE.CASH),
  reference: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});

const listAdvancesQuerySchema = z.object({
  workerId: z.string().regex(objectIdRegex, 'Invalid workerId').optional(),
  status: z.enum(['OPEN', 'PARTIALLY_DEDUCTED', 'DEDUCTED', 'all']).optional().default('all'),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
});

module.exports = {
  createAdvanceSchema,
  listAdvancesQuerySchema,
};
