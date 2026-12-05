const asyncHandler = require('express-async-handler');
const workerService = require('../services/worker.service');

const listWorkers = asyncHandler(async (req, res) => {
  const result = await workerService.listWorkers(req.validated.query);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const getWorker = asyncHandler(async (req, res) => {
  const worker = await workerService.getWorkerById(req.validated.params.id);
  res.status(200).json({
    success: true,
    data: { worker },
  });
});

const createWorker = asyncHandler(async (req, res) => {
  const worker = await workerService.createWorker(req.validated.body, req.user, req.ip);
  res.status(201).json({
    success: true,
    message: 'Worker created successfully.',
    data: { worker },
  });
});

const updateWorker = asyncHandler(async (req, res) => {
  const worker = await workerService.updateWorker(
    req.validated.params.id,
    req.validated.body,
    req.user,
    req.ip
  );
  res.status(200).json({
    success: true,
    message: 'Worker updated successfully.',
    data: { worker },
  });
});

const toggleWorkerStatus = asyncHandler(async (req, res) => {
  const { isActive, reason } = req.validated.body;
  const worker = await workerService.setWorkerStatus(
    req.validated.params.id,
    isActive,
    reason,
    req.user,
    req.ip
  );
  res.status(200).json({
    success: true,
    message: isActive ? 'Worker reactivated.' : 'Worker deactivated.',
    data: { worker },
  });
});

const resetWorkerPassword = asyncHandler(async (req, res) => {
  await workerService.resetWorkerPassword(
    req.validated.params.id,
    req.validated.body.newPassword,
    req.user,
    req.ip
  );
  res.status(200).json({
    success: true,
    message: 'Worker password reset successfully.',
  });
});

module.exports = {
  listWorkers,
  getWorker,
  createWorker,
  updateWorker,
  toggleWorkerStatus,
  resetWorkerPassword,
};
