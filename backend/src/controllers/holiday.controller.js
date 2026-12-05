const asyncHandler = require('express-async-handler');
const holidayService = require('../services/holiday.service');

const listHolidays = asyncHandler(async (req, res) => {
  const holidays = await holidayService.listHolidays(req.validated.query);
  res.status(200).json({
    success: true,
    data: { holidays },
  });
});

const createHoliday = asyncHandler(async (req, res) => {
  const holiday = await holidayService.createHoliday(req.validated.body, req.user, req.ip);
  res.status(201).json({
    success: true,
    message: 'Holiday created successfully.',
    data: { holiday },
  });
});

const updateHoliday = asyncHandler(async (req, res) => {
  const holiday = await holidayService.updateHoliday(
    req.validated.params.id,
    req.validated.body,
    req.user,
    req.ip
  );
  res.status(200).json({
    success: true,
    message: 'Holiday updated successfully.',
    data: { holiday },
  });
});

const deleteHoliday = asyncHandler(async (req, res) => {
  await holidayService.deleteHoliday(req.validated.params.id, req.user, req.ip);
  res.status(200).json({
    success: true,
    message: 'Holiday deleted successfully.',
  });
});

module.exports = {
  listHolidays,
  createHoliday,
  updateHoliday,
  deleteHoliday,
};
