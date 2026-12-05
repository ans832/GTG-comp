const express = require('express');
const { ROLES } = require('../config/constants');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const holidayController = require('../controllers/holiday.controller');
const {
  createHolidaySchema,
  updateHolidaySchema,
  listHolidaysQuerySchema,
  holidayIdParamSchema,
} = require('../validators/holiday.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', validate({ query: listHolidaysQuerySchema }), holidayController.listHolidays);

router.post(
  '/',
  requireRole(ROLES.ADMIN),
  validate({ body: createHolidaySchema }),
  holidayController.createHoliday
);

router.put(
  '/:id',
  requireRole(ROLES.ADMIN),
  validate({ params: holidayIdParamSchema, body: updateHolidaySchema }),
  holidayController.updateHoliday
);

router.delete(
  '/:id',
  requireRole(ROLES.ADMIN),
  validate({ params: holidayIdParamSchema }),
  holidayController.deleteHoliday
);

module.exports = router;
