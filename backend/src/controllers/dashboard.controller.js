const asyncHandler = require('express-async-handler');
const dashboardService = require('../services/dashboard.service');

const getAdminDashboard = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getAdminDashboard();
  res.status(200).json({ success: true, data });
});

const getWorkerDashboard = asyncHandler(async (req, res) => {
  const month = typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
    ? req.query.month
    : undefined;
  const data = await dashboardService.getWorkerDashboard(req.user.id, month);
  res.status(200).json({ success: true, data });
});

module.exports = {
  getAdminDashboard,
  getWorkerDashboard,
};
