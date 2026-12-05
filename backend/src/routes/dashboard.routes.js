const express = require('express');
const { ROLES } = require('../config/constants');
const { authenticate, requireRole } = require('../middleware/auth');
const dashboardController = require('../controllers/dashboard.controller');

const router = express.Router();

router.use(authenticate);

router.get('/admin', requireRole(ROLES.ADMIN), dashboardController.getAdminDashboard);
router.get('/worker', requireRole(ROLES.WORKER), dashboardController.getWorkerDashboard);

module.exports = router;
