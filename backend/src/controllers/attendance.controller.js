const asyncHandler = require('express-async-handler');
const { ROLES } = require('../config/constants');
const ApiError = require('../utils/ApiError');
const attendanceService = require('../services/attendance.service');

const getDaily = asyncHandler(async (req, res) => {
  const data = await attendanceService.getDailyAttendance(req.validated.query.date);
  res.status(200).json({ success: true, data });
});

const mark = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.markAttendance(req.validated.body, req.user, req.ip);
  res.status(201).json({
    success: true,
    message: 'Attendance marked successfully.',
    data: { attendance },
  });
});

const update = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.updateAttendance(
    req.validated.params.id,
    req.validated.body,
    req.user,
    req.ip
  );
  res.status(200).json({
    success: true,
    message: 'Attendance updated successfully.',
    data: { attendance },
  });
});

const bulkMark = asyncHandler(async (req, res) => {
  const records = await attendanceService.bulkMarkAttendance(req.validated.body, req.user, req.ip);
  res.status(200).json({
    success: true,
    message: `Saved attendance for ${records.length} worker(s).`,
    data: { records },
  });
});

const getMonthly = asyncHandler(async (req, res) => {
  const { month, workerId } = req.validated.query;
  let effectiveWorkerId = workerId;

  if (req.user.role === ROLES.WORKER) {
    if (workerId && workerId !== req.user.id) {
      throw new ApiError(403, 'Access denied: you can only view your own attendance.');
    }
    effectiveWorkerId = req.user.id;
  }

  const data = await attendanceService.getMonthlyAttendance({
    month,
    workerId: effectiveWorkerId,
  });
  res.status(200).json({ success: true, data });
});

const getAuditHistory = asyncHandler(async (req, res) => {
  const logs = await attendanceService.getAttendanceAuditHistory(req.validated.params.id);
  res.status(200).json({ success: true, data: { logs } });
});

const unmark = asyncHandler(async (req, res) => {
  await attendanceService.unmarkAttendance(req.validated.params.id, req.user, req.ip);
  res.status(200).json({
    success: true,
    message: 'Attendance unmarked successfully.',
  });
});

module.exports = {
  getDaily,
  mark,
  update,
  unmark,
  bulkMark,
  getMonthly,
  getAuditHistory,
};
