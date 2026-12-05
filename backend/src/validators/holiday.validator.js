const { z } = require('zod');

const objectIdRegex = /^[a-f\d]{24}$/i;

const createHolidaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  name: z.string().trim().min(1, 'Holiday name is required').max(120),
  isPaid: z.boolean().default(true),
  notes: z.string().trim().max(500).optional().default(''),
});

const updateHolidaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional(),
  name: z.string().trim().min(1).max(120).optional(),
  isPaid: z.boolean().optional(),
  notes: z.string().trim().max(500).optional(),
});

const listHolidaysQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM')
    .optional(),
  year: z
    .string()
    .regex(/^\d{4}$/, 'Year must be YYYY')
    .optional(),
});

const holidayIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid holiday ID'),
});

module.exports = {
  createHolidaySchema,
  updateHolidaySchema,
  listHolidaysQuerySchema,
  holidayIdParamSchema,
};
