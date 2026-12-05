const express = require('express');
const { ROLES } = require('../config/constants');
const { authenticate, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const partyController = require('../controllers/party.controller');
const {
  createPartySchema,
  updatePartySchema,
  recordSupplySchema,
  recordPartyPaymentSchema,
  listPartiesQuerySchema,
  ledgerQuerySchema,
  partyIdParamSchema,
} = require('../validators/party.validator');

const router = express.Router();

router.use(authenticate, requireRole(ROLES.ADMIN));

router.get('/', validate({ query: listPartiesQuerySchema }), partyController.listParties);
router.post('/', validate({ body: createPartySchema }), partyController.createParty);

router.put(
  '/:id',
  validate({ params: partyIdParamSchema, body: updatePartySchema }),
  partyController.updateParty
);

router.get(
  '/:id/ledger',
  validate({ params: partyIdParamSchema, query: ledgerQuerySchema }),
  partyController.getLedger
);

router.post(
  '/:id/supplies',
  validate({ params: partyIdParamSchema, body: recordSupplySchema }),
  partyController.recordSupply
);

router.post(
  '/:id/payments',
  validate({ params: partyIdParamSchema, body: recordPartyPaymentSchema }),
  partyController.recordPayment
);

module.exports = router;
