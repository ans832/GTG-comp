const express = require('express');
const { ROLES } = require('../config/constants');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const paymentController = require('../controllers/payment.controller');
const {
  recordPaymentSchema,
  correctPaymentSchema,
  listPaymentsQuerySchema,
  paymentIdParamSchema,
} = require('../validators/payment.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', validate({ query: listPaymentsQuerySchema }), paymentController.list);

router.post(
  '/',
  requireRole(ROLES.ADMIN),
  validate({ body: recordPaymentSchema }),
  paymentController.record
);

router.post(
  '/:id/correct',
  requireRole(ROLES.ADMIN),
  validate({ params: paymentIdParamSchema, body: correctPaymentSchema }),
  paymentController.correct
);

module.exports = router;
