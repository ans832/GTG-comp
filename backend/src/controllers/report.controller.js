const asyncHandler = require('express-async-handler');
const reportService = require('../services/report.service');

function sendReport(res, reportKey, rows, format) {
  if (format === 'csv') {
    const csv = reportService.formatReportCsv(reportKey, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${reportKey}-report.csv"`);
    return res.status(200).send(csv);
  }
  return res.status(200).json({ success: true, data: { rows } });
}

const attendanceReport = asyncHandler(async (req, res) => {
  const rows = await reportService.getAttendanceReport(req.query.month);
  return sendReport(res, 'attendance', rows, req.query.format);
});

const payrollReport = asyncHandler(async (req, res) => {
  const rows = await reportService.getPayrollReport(req.query.month);
  return sendReport(res, 'payroll', rows, req.query.format);
});

const overtimeReport = asyncHandler(async (req, res) => {
  const rows = await reportService.getOvertimeReport(req.query.month);
  return sendReport(res, 'overtime', rows, req.query.format);
});

const advanceReport = asyncHandler(async (req, res) => {
  const rows = await reportService.getAdvanceReport();
  return sendReport(res, 'advances', rows, req.query.format);
});

const salaryPaymentReport = asyncHandler(async (req, res) => {
  const rows = await reportService.getSalaryPaymentReport(req.query.month);
  return sendReport(res, 'salary-payments', rows, req.query.format);
});

const receivablesReport = asyncHandler(async (req, res) => {
  const rows = await reportService.getReceivablesReport();
  return sendReport(res, 'receivables', rows, req.query.format);
});

const goodsSuppliedReport = asyncHandler(async (req, res) => {
  const rows = await reportService.getGoodsSuppliedReport({
    month: req.query.month,
    from: req.query.from,
    to: req.query.to,
  });
  return sendReport(res, 'goods-supplied', rows, req.query.format);
});

module.exports = {
  attendanceReport,
  payrollReport,
  overtimeReport,
  advanceReport,
  salaryPaymentReport,
  receivablesReport,
  goodsSuppliedReport,
};
