const asyncHandler = require('express-async-handler');
const { ROLES } = require('../config/constants');
const ApiError = require('../utils/ApiError');
const advanceService = require('../services/advance.service');

const listAdvances = asyncHandler(async (req, res) => {
  const { workerId, status, month } = req.validated.query;
  let effectiveWorkerId = workerId;

  if (req.user.role === ROLES.WORKER) {
    if (workerId && workerId !== req.user.id) {
      throw new ApiError(403, 'Access denied: you can only view your own advances.');
    }
    effectiveWorkerId = req.user.id;
  }

  const data = await advanceService.listAdvances({
    workerId: effectiveWorkerId,
    status,
    month,
  });
  res.status(200).json({ success: true, data });
});

const createAdvance = asyncHandler(async (req, res) => {
  const advance = await advanceService.createAdvance(req.validated.body, req.user, req.ip);
  res.status(201).json({
    success: true,
    message: 'Salary advance recorded successfully.',
    data: { advance },
  });
});

module.exports = {
  listAdvances,
  createAdvance,
};
