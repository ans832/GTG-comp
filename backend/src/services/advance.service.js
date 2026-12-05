const SalaryAdvance = require('../models/SalaryAdvance');
const Worker = require('../models/Worker');
const ApiError = require('../utils/ApiError');
const { recordAudit } = require('./audit.service');

async function listAdvances({ workerId, status = 'all', month } = {}) {
  const filter = {};
  if (workerId) filter.workerId = workerId;
  if (status && status !== 'all') filter.status = status;
  if (month) filter.month = month;

  const advances = await SalaryAdvance.find(filter)
    .populate('workerId', 'name employeeCode')
    .sort({ date: -1, createdAt: -1 })
    .lean({ virtuals: true });

  const totalGivenPaise = advances.reduce((sum, a) => sum + a.amountPaise, 0);
  const totalDeductedPaise = advances.reduce((sum, a) => sum + a.deductedPaise, 0);
  const totalRemainingPaise = advances.reduce(
    (sum, a) => sum + Math.max(0, a.amountPaise - a.deductedPaise),
    0
  );

  return {
    advances: advances.map((a) => ({
      ...a,
      remainingPaise: Math.max(0, a.amountPaise - a.deductedPaise),
    })),
    summary: {
      totalGivenPaise,
      totalDeductedPaise,
      totalRemainingPaise,
    },
  };
}

async function getOutstandingAdvancesForWorker(workerId, session = null) {
  const query = SalaryAdvance.find({
    workerId,
    status: { $in: ['OPEN', 'PARTIALLY_DEDUCTED'] },
  }).sort({ date: 1, createdAt: 1 });

  if (session) query.session(session);
  const list = await query;
  return list.filter((a) => a.amountPaise - a.deductedPaise > 0);
}

async function createAdvance(data, actor, ipAddress = '') {
  const worker = await Worker.findById(data.workerId).lean();
  if (!worker) {
    throw new ApiError(404, 'Worker not found.');
  }
  if (!worker.isActive) {
    throw new ApiError(400, 'Cannot issue an advance to an inactive worker.');
  }

  const advance = await SalaryAdvance.create({
    workerId: data.workerId,
    amountPaise: data.amountPaise,
    deductedPaise: 0,
    date: data.date,
    month: data.date.slice(0, 7),
    paymentMode: data.paymentMode,
    reference: data.reference || '',
    notes: data.notes || '',
    status: 'OPEN',
    recordedBy: actor.id,
  });

  await recordAudit({
    actor,
    action: 'ADVANCE_RECORDED',
    entityType: 'SalaryAdvance',
    entityId: String(advance._id),
    after: {
      workerId: String(advance.workerId),
      amountPaise: advance.amountPaise,
      date: advance.date,
      paymentMode: advance.paymentMode,
    },
    ipAddress,
  });

  return advance.toObject({ virtuals: true });
}

module.exports = {
  listAdvances,
  getOutstandingAdvancesForWorker,
  createAdvance,
};
