const express = require('express');
const { ROLES } = require('../config/constants');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const payrollController = require('../controllers/payroll.controller');
const {
  previewPayrollQuerySchema,
  generatePayrollSchema,
  listPayrollQuerySchema,
  payrollIdParamSchema,
  reopenPayrollSchema,
} = require('../validators/payroll.validator');

const router = express.Router();

router.use(authenticate);

router.get(
  '/preview',
  requireRole(ROLES.ADMIN),
  validate({ query: previewPayrollQuerySchema }),
  payrollController.preview
);

router.get('/', validate({ query: listPayrollQuerySchema }), payrollController.list);

router.get(
  '/:id',
  validate({ params: payrollIdParamSchema }),
  payrollController.getById
);

router.post(
  '/generate',
  requireRole(ROLES.ADMIN),
  validate({ body: generatePayrollSchema }),
  payrollController.generate
);

router.post(
  '/:id/approve',
  requireRole(ROLES.ADMIN),
  validate({ params: payrollIdParamSchema }),
  payrollController.approve
);

router.post(
  '/:id/lock',
  requireRole(ROLES.ADMIN),
  validate({ params: payrollIdParamSchema }),
  payrollController.lock
);

router.post(
  '/:id/reopen',
  requireRole(ROLES.ADMIN),
  validate({ params: payrollIdParamSchema, body: reopenPayrollSchema }),
  payrollController.reopen
);

module.exports = router;
