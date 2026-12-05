const asyncHandler = require('express-async-handler');
const { ROLES } = require('../config/constants');
const ApiError = require('../utils/ApiError');
const paymentService = require('../services/payment.service');

const list = asyncHandler(async (req, res) => {
  const { workerId, payrollId, month } = req.validated.query;
  let effectiveWorkerId = workerId;

  if (req.user.role === ROLES.WORKER) {
    if (workerId && workerId !== req.user.id) {
      throw new ApiError(403, 'Access denied: you can only view your own payments.');
    }
    effectiveWorkerId = req.user.id;
  }

  const payments = await paymentService.listPayments({
    workerId: effectiveWorkerId,
    payrollId,
    month,
  });
  res.status(200).json({ success: true, data: { payments } });
});

const record = asyncHandler(async (req, res) => {
  const result = await paymentService.recordSalaryPayment(req.validated.body, req.user, req.ip);
  res.status(201).json({
    success: true,
    message: 'Salary payment recorded successfully.',
    data: result,
  });
});

const correct = asyncHandler(async (req, res) => {
  const result = await paymentService.correctSalaryPayment(
    req.validated.params.id,
    req.validated.body,
    req.user,
    req.ip
  );
  res.status(201).json({
    success: true,
    message: 'Payment correction entry recorded.',
    data: result,
  });
});

module.exports = {
  list,
  record,
  correct,
};
