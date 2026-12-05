const SalaryPayment = require('../models/SalaryPayment');
const Payroll = require('../models/Payroll');
const ApiError = require('../utils/ApiError');
const { runInTransaction } = require('../utils/transaction');
const { recordAudit } = require('./audit.service');

async function listPayments({ workerId, payrollId, month } = {}) {
  const filter = {};
  if (workerId) filter.workerId = workerId;
  if (payrollId) filter.payrollId = payrollId;
  if (month) filter.month = month;

  return SalaryPayment.find(filter)
    .populate('workerId', 'name employeeCode')
    .sort({ date: -1, createdAt: -1 })
    .lean();
}

async function recordSalaryPayment(
  { payrollId, date, amountPaise, method, reference = '', notes = '', allowOverpayment = false },
  actor,
  ipAddress = ''
) {
  return runInTransaction(async (session) => {
    const query = Payroll.findById(payrollId);
    if (session) query.session(session);
    const payroll = await query;

    if (!payroll) {
      throw new ApiError(404, 'Payroll record not found.');
    }

    const outstanding = Math.max(0, payroll.netPayablePaise - payroll.totalPaidPaise);
    if (!allowOverpayment && amountPaise > outstanding) {
      throw new ApiError(
        400,
        `Payment exceeds remaining salary balance (${(outstanding / 100).toFixed(2)} INR). Enable explicit overpayment option to proceed.`
      );
    }

    const created = await SalaryPayment.create(
      [
        {
          workerId: payroll.workerId,
          payrollId: payroll._id,
          month: payroll.month,
          date,
          amountPaise,
          method,
          reference,
          notes,
          isOverpaymentAllowed: allowOverpayment,
          isCorrection: false,
          recordedBy: actor.id,
        },
      ],
      session ? { session } : undefined
    );

    const payment = created[0];
    payroll.totalPaidPaise += amountPaise;
    payroll.closingBalancePaise = payroll.netPayablePaise - payroll.totalPaidPaise;
    payroll.remainingBalancePaise = Math.max(0, payroll.closingBalancePaise);
    await payroll.save(session ? { session } : undefined);

    await recordAudit({
      actor,
      action: 'SALARY_PAYMENT_RECORDED',
      entityType: 'SalaryPayment',
      entityId: String(payment._id),
      after: {
        payrollId: String(payroll._id),
        workerId: String(payroll.workerId),
        amountPaise,
        method,
        remainingBalancePaise: payroll.remainingBalancePaise,
      },
      ipAddress,
      session,
    });

    return { payment: payment.toObject(), payroll: payroll.toObject() };
  });
}

async function correctSalaryPayment(
  paymentId,
  { date, adjustmentPaise, method, reference = '', reason },
  actor,
  ipAddress = ''
) {
  return runInTransaction(async (session) => {
    const origQuery = SalaryPayment.findById(paymentId);
    if (session) origQuery.session(session);
    const original = await origQuery;

    if (!original) {
      throw new ApiError(404, 'Original salary payment not found.');
    }

    const payrollQuery = Payroll.findById(original.payrollId);
    if (session) payrollQuery.session(session);
    const payroll = await payrollQuery;

    if (!payroll) {
      throw new ApiError(404, 'Associated payroll not found.');
    }

    const nextTotalPaid = payroll.totalPaidPaise + adjustmentPaise;
    if (nextTotalPaid < 0) {
      throw new ApiError(400, 'Correction would result in negative total paid salary.');
    }

    const created = await SalaryPayment.create(
      [
        {
          workerId: original.workerId,
          payrollId: original.payrollId,
          month: original.month,
          date,
          amountPaise: adjustmentPaise,
          method,
          reference,
          notes: `Correction for payment ${original._id}: ${reason}`,
          isOverpaymentAllowed: false,
          isCorrection: true,
          correctsPaymentId: original._id,
          recordedBy: actor.id,
        },
      ],
      session ? { session } : undefined
    );

    const correction = created[0];
    payroll.totalPaidPaise = nextTotalPaid;
    payroll.closingBalancePaise = payroll.netPayablePaise - payroll.totalPaidPaise;
    payroll.remainingBalancePaise = Math.max(0, payroll.closingBalancePaise);
    await payroll.save(session ? { session } : undefined);

    await recordAudit({
      actor,
      action: 'SALARY_PAYMENT_CORRECTED',
      entityType: 'SalaryPayment',
      entityId: String(correction._id),
      before: { totalPaidPaise: nextTotalPaid - adjustmentPaise },
      after: {
        correctsPaymentId: String(original._id),
        adjustmentPaise,
        totalPaidPaise: payroll.totalPaidPaise,
        remainingBalancePaise: payroll.remainingBalancePaise,
      },
      reason,
      ipAddress,
      session,
    });

    return { correction: correction.toObject(), payroll: payroll.toObject() };
  });
}

module.exports = {
  listPayments,
  recordSalaryPayment,
  correctSalaryPayment,
};
