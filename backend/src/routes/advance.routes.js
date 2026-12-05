const express = require('express');
const { ROLES } = require('../config/constants');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const advanceController = require('../controllers/advance.controller');
const { createAdvanceSchema, listAdvancesQuerySchema } = require('../validators/advance.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', validate({ query: listAdvancesQuerySchema }), advanceController.listAdvances);

router.post(
  '/',
  requireRole(ROLES.ADMIN),
  validate({ body: createAdvanceSchema }),
  advanceController.createAdvance
);

module.exports = router;
