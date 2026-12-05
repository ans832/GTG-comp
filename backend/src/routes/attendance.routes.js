const express = require('express');
const { ROLES } = require('../config/constants');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const attendanceController = require('../controllers/attendance.controller');
const {
  markAttendanceSchema,
  updateAttendanceSchema,
  bulkMarkAttendanceSchema,
  dailyQuerySchema,
  monthlyQuerySchema,
  attendanceIdParamSchema,
} = require('../validators/attendance.validator');

const router = express.Router();

router.use(authenticate);

router.get(
  '/daily',
  requireRole(ROLES.ADMIN),
  validate({ query: dailyQuerySchema }),
  attendanceController.getDaily
);

router.get(
  '/monthly',
  validate({ query: monthlyQuerySchema }),
  attendanceController.getMonthly
);

router.post(
  '/',
  requireRole(ROLES.ADMIN),
  validate({ body: markAttendanceSchema }),
  attendanceController.mark
);

router.post(
  '/bulk',
  requireRole(ROLES.ADMIN),
  validate({ body: bulkMarkAttendanceSchema }),
  attendanceController.bulkMark
);

router.put(
  '/:id',
  requireRole(ROLES.ADMIN),
  validate({ params: attendanceIdParamSchema, body: updateAttendanceSchema }),
  attendanceController.update
);

router.delete(
  '/:id',
  requireRole(ROLES.ADMIN),
  validate({ params: attendanceIdParamSchema }),
  attendanceController.unmark
);

router.get(
  '/:id/audit',
  requireRole(ROLES.ADMIN),
  validate({ params: attendanceIdParamSchema }),
  attendanceController.getAuditHistory
);

module.exports = router;
