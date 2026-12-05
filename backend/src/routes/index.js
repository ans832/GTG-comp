const express = require('express');
const authRoutes = require('./auth.routes');
const workerRoutes = require('./worker.routes');
const holidayRoutes = require('./holiday.routes');
const attendanceRoutes = require('./attendance.routes');
const advanceRoutes = require('./advance.routes');
const payrollRoutes = require('./payroll.routes');
const paymentRoutes = require('./payment.routes');
const partyRoutes = require('./party.routes');
const dashboardRoutes = require('./dashboard.routes');
const reportRoutes = require('./report.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    timezone: process.env.TZ || 'Asia/Kolkata',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/workers', workerRoutes);
router.use('/holidays', holidayRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/advances', advanceRoutes);
router.use('/payrolls', payrollRoutes);
router.use('/salary-payments', paymentRoutes);
router.use('/parties', partyRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);

module.exports = router;
