const bcrypt = require('bcryptjs');
const Worker = require('../models/Worker');
const Admin = require('../models/Admin');
const ApiError = require('../utils/ApiError');
const { recordAudit } = require('./audit.service');

async function listWorkers({ search = '', status = 'active', page = 1, limit = 50 }) {
  const filter = {};
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;

  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { employeeCode: regex }, { phone: regex }, { username: regex }];
  }

  const skip = (page - 1) * limit;
  const [workers, total] = await Promise.all([
    Worker.find(filter).sort({ isActive: -1, name: 1 }).skip(skip).limit(limit).lean(),
    Worker.countDocuments(filter),
  ]);

  return {
    workers,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

async function getWorkerById(id) {
  const worker = await Worker.findById(id).lean();
  if (!worker) {
    throw new ApiError(404, 'Worker not found.');
  }
  return worker;
}

async function createWorker(data, actor, ipAddress = '') {
  const normalizedUsername = data.username.trim().toLowerCase();
  const normalizedCode = data.employeeCode.trim().toUpperCase();

  const [existingAdmin, existingWorker] = await Promise.all([
    Admin.findOne({ username: normalizedUsername }).lean(),
    Worker.findOne({
      $or: [{ username: normalizedUsername }, { employeeCode: normalizedCode }],
    }).lean(),
  ]);

  if (existingAdmin || (existingWorker && existingWorker.username === normalizedUsername)) {
    throw new ApiError(409, 'Username is already in use.');
  }
  if (existingWorker && existingWorker.employeeCode === normalizedCode) {
    throw new ApiError(409, 'Employee code is already in use.');
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  const worker = await Worker.create({
    employeeCode: normalizedCode,
    name: data.name,
    phone: data.phone,
    address: data.address || '',
    joiningDate: data.joiningDate,
    username: normalizedUsername,
    passwordHash,
    monthlyBaseSalaryPaise: data.monthlyBaseSalaryPaise,
    salaryType: data.salaryType,
    standardDailyHours: data.standardDailyHours,
    defaultCheckIn: data.defaultCheckIn || '09:00',
    defaultCheckOut: data.defaultCheckOut || '19:00',
    overtimeHourlyRatePaise: data.overtimeHourlyRatePaise,
    mondayHourlyRatePaise: data.mondayHourlyRatePaise,
    holidayHourlyRatePaise: data.holidayHourlyRatePaise,
    countMondayWorkAsOvertime: data.countMondayWorkAsOvertime,
    paymentDetails: data.paymentDetails || {},
  });

  const result = worker.toObject();
  delete result.passwordHash;

  await recordAudit({
    actor,
    action: 'WORKER_CREATED',
    entityType: 'Worker',
    entityId: String(worker._id),
    after: {
      employeeCode: result.employeeCode,
      name: result.name,
      monthlyBaseSalaryPaise: result.monthlyBaseSalaryPaise,
      salaryType: result.salaryType,
    },
    ipAddress,
  });

  return result;
}

async function updateWorker(id, data, actor, ipAddress = '') {
  const worker = await Worker.findById(id);
  if (!worker) {
    throw new ApiError(404, 'Worker not found.');
  }

  const before = {
    employeeCode: worker.employeeCode,
    name: worker.name,
    phone: worker.phone,
    monthlyBaseSalaryPaise: worker.monthlyBaseSalaryPaise,
    salaryType: worker.salaryType,
    standardDailyHours: worker.standardDailyHours,
    overtimeHourlyRatePaise: worker.overtimeHourlyRatePaise,
    mondayHourlyRatePaise: worker.mondayHourlyRatePaise,
    holidayHourlyRatePaise: worker.holidayHourlyRatePaise,
  };

  if (data.username) {
    const normalizedUsername = data.username.trim().toLowerCase();
    const [adminConflict, workerConflict] = await Promise.all([
      Admin.findOne({ username: normalizedUsername }).lean(),
      Worker.findOne({ username: normalizedUsername, _id: { $ne: id } }).lean(),
    ]);
    if (adminConflict || workerConflict) {
      throw new ApiError(409, 'Username is already in use.');
    }
    worker.username = normalizedUsername;
  }

  if (data.employeeCode) {
    const normalizedCode = data.employeeCode.trim().toUpperCase();
    const codeConflict = await Worker.findOne({ employeeCode: normalizedCode, _id: { $ne: id } }).lean();
    if (codeConflict) {
      throw new ApiError(409, 'Employee code is already in use.');
    }
    worker.employeeCode = normalizedCode;
  }

  const editableFields = [
    'name',
    'phone',
    'address',
    'joiningDate',
    'monthlyBaseSalaryPaise',
    'salaryType',
    'standardDailyHours',
    'defaultCheckIn',
    'defaultCheckOut',
    'overtimeHourlyRatePaise',
    'mondayHourlyRatePaise',
    'holidayHourlyRatePaise',
    'countMondayWorkAsOvertime',
  ];

  for (const field of editableFields) {
    if (data[field] !== undefined) {
      worker[field] = data[field];
    }
  }

  if (data.paymentDetails) {
    worker.paymentDetails = {
      ...worker.paymentDetails?.toObject?.(),
      ...data.paymentDetails,
    };
  }

  await worker.save();
  const result = worker.toObject();
  delete result.passwordHash;

  await recordAudit({
    actor,
    action: 'WORKER_UPDATED',
    entityType: 'Worker',
    entityId: String(worker._id),
    before,
    after: {
      employeeCode: result.employeeCode,
      name: result.name,
      phone: result.phone,
      monthlyBaseSalaryPaise: result.monthlyBaseSalaryPaise,
      salaryType: result.salaryType,
      standardDailyHours: result.standardDailyHours,
      overtimeHourlyRatePaise: result.overtimeHourlyRatePaise,
      mondayHourlyRatePaise: result.mondayHourlyRatePaise,
      holidayHourlyRatePaise: result.holidayHourlyRatePaise,
    },
    ipAddress,
  });

  return result;
}

async function setWorkerStatus(id, isActive, reason, actor, ipAddress = '') {
  const worker = await Worker.findById(id);
  if (!worker) {
    throw new ApiError(404, 'Worker not found.');
  }

  const prev = worker.isActive;
  worker.isActive = isActive;
  worker.deactivatedAt = isActive ? null : new Date();
  await worker.save();

  const result = worker.toObject();
  delete result.passwordHash;

  await recordAudit({
    actor,
    action: isActive ? 'WORKER_REACTIVATED' : 'WORKER_DEACTIVATED',
    entityType: 'Worker',
    entityId: String(worker._id),
    before: { isActive: prev },
    after: { isActive },
    reason,
    ipAddress,
  });

  return result;
}

async function resetWorkerPassword(id, newPassword, actor, ipAddress = '') {
  const worker = await Worker.findById(id).select('+passwordHash');
  if (!worker) {
    throw new ApiError(404, 'Worker not found.');
  }

  worker.passwordHash = await bcrypt.hash(newPassword, 12);
  await worker.save();

  await recordAudit({
    actor,
    action: 'WORKER_PASSWORD_RESET',
    entityType: 'Worker',
    entityId: String(worker._id),
    ipAddress,
  });
}

module.exports = {
  listWorkers,
  getWorkerById,
  createWorker,
  updateWorker,
  setWorkerStatus,
  resetWorkerPassword,
};
