const express = require('express');
const { ROLES } = require('../config/constants');
const { authenticate, requireRole } = require('../middleware/auth');
const reportController = require('../controllers/report.controller');

const router = express.Router();

router.use(authenticate, requireRole(ROLES.ADMIN));

router.get('/attendance', reportController.attendanceReport);
router.get('/payroll', reportController.payrollReport);
router.get('/overtime', reportController.overtimeReport);
router.get('/advances', reportController.advanceReport);
router.get('/salary-payments', reportController.salaryPaymentReport);
router.get('/receivables', reportController.receivablesReport);
router.get('/goods-supplied', reportController.goodsSuppliedReport);

module.exports = router;
