const Holiday = require('../models/Holiday');
const ApiError = require('../utils/ApiError');
const { recordAudit } = require('./audit.service');

async function listHolidays({ month, year } = {}) {
  const filter = {};
  if (month) {
    filter.month = month;
  } else if (year) {
    filter.month = new RegExp(`^${year}-`);
  }
  return Holiday.find(filter).sort({ date: 1 }).lean();
}

async function createHoliday(data, actor, ipAddress = '') {
  const month = data.date.slice(0, 7);
  const existing = await Holiday.findOne({ date: data.date }).lean();
  if (existing) {
    throw new ApiError(409, `A holiday already exists on ${data.date} (${existing.name}).`);
  }

  const holiday = await Holiday.create({
    date: data.date,
    month,
    name: data.name,
    isPaid: data.isPaid,
    notes: data.notes || '',
    createdBy: actor.id,
  });

  await recordAudit({
    actor,
    action: 'HOLIDAY_CREATED',
    entityType: 'Holiday',
    entityId: String(holiday._id),
    after: { date: holiday.date, name: holiday.name, isPaid: holiday.isPaid },
    ipAddress,
  });

  return holiday.toObject();
}

async function updateHoliday(id, data, actor, ipAddress = '') {
  const holiday = await Holiday.findById(id);
  if (!holiday) {
    throw new ApiError(404, 'Holiday not found.');
  }

  const before = { date: holiday.date, name: holiday.name, isPaid: holiday.isPaid, notes: holiday.notes };

  if (data.date && data.date !== holiday.date) {
    const conflict = await Holiday.findOne({ date: data.date, _id: { $ne: id } }).lean();
    if (conflict) {
      throw new ApiError(409, `Another holiday already exists on ${data.date}.`);
    }
    holiday.date = data.date;
    holiday.month = data.date.slice(0, 7);
  }
  if (data.name !== undefined) holiday.name = data.name;
  if (data.isPaid !== undefined) holiday.isPaid = data.isPaid;
  if (data.notes !== undefined) holiday.notes = data.notes;

  await holiday.save();

  await recordAudit({
    actor,
    action: 'HOLIDAY_UPDATED',
    entityType: 'Holiday',
    entityId: String(holiday._id),
    before,
    after: { date: holiday.date, name: holiday.name, isPaid: holiday.isPaid, notes: holiday.notes },
    ipAddress,
  });

  return holiday.toObject();
}

async function deleteHoliday(id, actor, ipAddress = '') {
  const holiday = await Holiday.findById(id);
  if (!holiday) {
    throw new ApiError(404, 'Holiday not found.');
  }

  const snapshot = { date: holiday.date, name: holiday.name, isPaid: holiday.isPaid };
  await holiday.deleteOne();

  await recordAudit({
    actor,
    action: 'HOLIDAY_DELETED',
    entityType: 'Holiday',
    entityId: String(id),
    before: snapshot,
    ipAddress,
  });
}

module.exports = {
  listHolidays,
  createHoliday,
  updateHoliday,
  deleteHoliday,
};
