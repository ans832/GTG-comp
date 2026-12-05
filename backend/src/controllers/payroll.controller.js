const asyncHandler = require('express-async-handler');
const { ROLES } = require('../config/constants');
const ApiError = require('../utils/ApiError');
const payrollService = require('../services/payroll.service');

const preview = asyncHandler(async (req, res) => {
  const data = await payrollService.previewPayroll(req.validated.query);
  res.status(200).json({ success: true, data });
});

const generate = asyncHandler(async (req, res) => {
  const payroll = await payrollService.generatePayroll(req.validated.body, req.user, req.ip);
  res.status(201).json({
    success: true,
    message: 'Payroll generated successfully.',
    data: { payroll },
  });
});

const list = asyncHandler(async (req, res) => {
  const { month, workerId, status } = req.validated.query;
  let effectiveWorkerId = workerId;

  if (req.user.role === ROLES.WORKER) {
    if (workerId && workerId !== req.user.id) {
      throw new ApiError(403, 'Access denied: you can only view your own payroll.');
    }
    effectiveWorkerId = req.user.id;
  }

  const payrolls = await payrollService.listPayrolls({
    month,
    workerId: effectiveWorkerId,
    status,
  });
  res.status(200).json({ success: true, data: { payrolls } });
});

const getById = asyncHandler(async (req, res) => {
  const payroll = await payrollService.getPayrollById(req.validated.params.id);
  if (req.user.role === ROLES.WORKER && String(payroll.workerId._id || payroll.workerId) !== req.user.id) {
    throw new ApiError(403, 'Access denied: you can only view your own payroll.');
  }
  res.status(200).json({ success: true, data: { payroll } });
});

const approve = asyncHandler(async (req, res) => {
  const payroll = await payrollService.approvePayroll(req.validated.params.id, req.user, req.ip);
  res.status(200).json({
    success: true,
    message: 'Payroll approved.',
    data: { payroll },
  });
});

const lock = asyncHandler(async (req, res) => {
  const payroll = await payrollService.lockPayroll(req.validated.params.id, req.user, req.ip);
  res.status(200).json({
    success: true,
    message: 'Payroll locked.',
    data: { payroll },
  });
});

const reopen = asyncHandler(async (req, res) => {
  const payroll = await payrollService.reopenPayroll(
    req.validated.params.id,
    req.validated.body.reason,
    req.user,
    req.ip
  );
  res.status(200).json({
    success: true,
    message: 'Payroll reopened to draft.',
    data: { payroll },
  });
});

module.exports = {
  preview,
  generate,
  list,
  getById,
  approve,
  lock,
  reopen,
};
