const express = require('express');
const { ROLES } = require('../config/constants');
const { authenticate, requireRole, requireSelfOrAdmin } = require('../middleware/auth');
const validate = require('../middleware/validate');
const workerController = require('../controllers/worker.controller');
const {
  createWorkerSchema,
  updateWorkerSchema,
  resetPasswordSchema,
  toggleStatusSchema,
  listWorkersQuerySchema,
  workerIdParamSchema,
} = require('../validators/worker.validator');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  requireRole(ROLES.ADMIN),
  validate({ query: listWorkersQuerySchema }),
  workerController.listWorkers
);

router.post(
  '/',
  requireRole(ROLES.ADMIN),
  validate({ body: createWorkerSchema }),
  workerController.createWorker
);

router.get(
  '/:id',
  validate({ params: workerIdParamSchema }),
  requireSelfOrAdmin('id'),
  workerController.getWorker
);

router.put(
  '/:id',
  requireRole(ROLES.ADMIN),
  validate({ params: workerIdParamSchema, body: updateWorkerSchema }),
  workerController.updateWorker
);

router.patch(
  '/:id/status',
  requireRole(ROLES.ADMIN),
  validate({ params: workerIdParamSchema, body: toggleStatusSchema }),
  workerController.toggleWorkerStatus
);

router.post(
  '/:id/reset-password',
  requireRole(ROLES.ADMIN),
  validate({ params: workerIdParamSchema, body: resetPasswordSchema }),
  workerController.resetWorkerPassword
);

module.exports = router;
