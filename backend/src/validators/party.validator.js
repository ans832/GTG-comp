const { z } = require('zod');
const { PAYMENT_MODE } = require('../config/constants');

const objectIdRegex = /^[a-f\d]{24}$/i;

const createPartySchema = z.object({
  name: z.string().trim().min(1, 'Party name is required').max(160),
  contactPerson: z.string().trim().max(120).optional().default(''),
  phone: z.string().trim().max(20).optional().default(''),
  address: z.string().trim().max(500).optional().default(''),
  openingBalancePaise: z.number().int().default(0),
  notes: z.string().trim().max(500).optional().default(''),
});

const updatePartySchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  contactPerson: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(20).optional(),
  address: z.string().trim().max(500).optional(),
  openingBalancePaise: z.number().int().optional(),
  notes: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
});

const supplyItemSchema = z.object({
  itemName: z.string().trim().min(1, 'Item name is required').max(160),
  quantity: z.number().positive('Quantity must be greater than 0'),
  unit: z.string().trim().min(1, 'Unit is required').max(30),
  ratePaise: z.number().int().min(0, 'Rate cannot be negative'),
});

const recordSupplySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  challanNumber: z.string().trim().max(80).optional().default(''),
  items: z.array(supplyItemSchema).min(1, 'At least one item is required').max(100),
  notes: z.string().trim().max(500).optional().default(''),
});

const recordPartyPaymentSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  amountPaise: z.number().int().min(1, 'Amount must be greater than 0'),
  method: z.enum(Object.values(PAYMENT_MODE)).default(PAYMENT_MODE.CASH),
  reference: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});

const listPartiesQuerySchema = z.object({
  search: z.string().trim().optional().default(''),
  status: z.enum(['active', 'inactive', 'all']).optional().default('active'),
});

const ledgerQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
});

const partyIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid party ID'),
});

module.exports = {
  createPartySchema,
  updatePartySchema,
  recordSupplySchema,
  recordPartyPaymentSchema,
  listPartiesQuerySchema,
  ledgerQuerySchema,
  partyIdParamSchema,
};
