const Party = require('../models/Party');
const GoodsSupply = require('../models/GoodsSupply');
const PartyPayment = require('../models/PartyPayment');
const ApiError = require('../utils/ApiError');
const { roundPaise } = require('../utils/money');
const { runInTransaction } = require('../utils/transaction');
const { recordAudit } = require('./audit.service');

async function listParties({ search = '', status = 'active' } = {}) {
  const filter = {};
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { contactPerson: regex }, { phone: regex }];
  }

  const parties = await Party.find(filter).sort({ name: 1 }).lean();

  const summary = parties.reduce(
    (acc, p) => {
      acc.totalOpeningPaise += p.openingBalancePaise;
      acc.totalSuppliedPaise += p.totalSuppliedPaise;
      acc.totalPaidPaise += p.totalPaidPaise;
      acc.totalOutstandingPaise += p.outstandingBalancePaise;
      return acc;
    },
    {
      totalOpeningPaise: 0,
      totalSuppliedPaise: 0,
      totalPaidPaise: 0,
      totalOutstandingPaise: 0,
    }
  );

  return { parties, summary };
}

async function createParty(data, actor, ipAddress = '') {
  const party = await Party.create({
    name: data.name,
    contactPerson: data.contactPerson || '',
    phone: data.phone || '',
    address: data.address || '',
    openingBalancePaise: data.openingBalancePaise || 0,
    totalSuppliedPaise: 0,
    totalPaidPaise: 0,
    outstandingBalancePaise: data.openingBalancePaise || 0,
    notes: data.notes || '',
  });

  await recordAudit({
    actor,
    action: 'PARTY_CREATED',
    entityType: 'Party',
    entityId: String(party._id),
    after: { name: party.name, openingBalancePaise: party.openingBalancePaise },
    ipAddress,
  });

  return party.toObject();
}

async function updateParty(id, data, actor, ipAddress = '') {
  const party = await Party.findById(id);
  if (!party) throw new ApiError(404, 'Party not found.');

  const before = {
    name: party.name,
    openingBalancePaise: party.openingBalancePaise,
    isActive: party.isActive,
  };

  if (data.name !== undefined) party.name = data.name;
  if (data.contactPerson !== undefined) party.contactPerson = data.contactPerson;
  if (data.phone !== undefined) party.phone = data.phone;
  if (data.address !== undefined) party.address = data.address;
  if (data.notes !== undefined) party.notes = data.notes;
  if (data.isActive !== undefined) party.isActive = data.isActive;
  if (data.openingBalancePaise !== undefined) {
    party.openingBalancePaise = data.openingBalancePaise;
  }

  party.outstandingBalancePaise =
    party.openingBalancePaise + party.totalSuppliedPaise - party.totalPaidPaise;

  await party.save();

  await recordAudit({
    actor,
    action: 'PARTY_UPDATED',
    entityType: 'Party',
    entityId: String(party._id),
    before,
    after: {
      name: party.name,
      openingBalancePaise: party.openingBalancePaise,
      outstandingBalancePaise: party.outstandingBalancePaise,
      isActive: party.isActive,
    },
    ipAddress,
  });

  return party.toObject();
}

async function recordGoodsSupply(partyId, data, actor, ipAddress = '') {
  const computedItems = data.items.map((item) => {
    const amountPaise = roundPaise(item.quantity * item.ratePaise);
    return {
      itemName: item.itemName,
      quantity: item.quantity,
      unit: item.unit,
      ratePaise: item.ratePaise,
      amountPaise,
    };
  });

  const totalAmountPaise = computedItems.reduce((sum, i) => sum + i.amountPaise, 0);
  if (totalAmountPaise <= 0) {
    throw new ApiError(400, 'Total goods supply amount must be greater than zero.');
  }

  return runInTransaction(async (session) => {
    const partyQuery = Party.findById(partyId);
    if (session) partyQuery.session(session);
    const party = await partyQuery;
    if (!party) throw new ApiError(404, 'Party not found.');

    const created = await GoodsSupply.create(
      [
        {
          partyId,
          date: data.date,
          month: data.date.slice(0, 7),
          challanNumber: data.challanNumber || '',
          items: computedItems,
          totalAmountPaise,
          notes: data.notes || '',
          recordedBy: actor.id,
        },
      ],
      session ? { session } : undefined
    );

    const supply = created[0];
    party.totalSuppliedPaise += totalAmountPaise;
    party.outstandingBalancePaise =
      party.openingBalancePaise + party.totalSuppliedPaise - party.totalPaidPaise;
    await party.save(session ? { session } : undefined);

    await recordAudit({
      actor,
      action: 'GOODS_SUPPLY_RECORDED',
      entityType: 'GoodsSupply',
      entityId: String(supply._id),
      after: {
        partyId: String(partyId),
        date: supply.date,
        challanNumber: supply.challanNumber,
        totalAmountPaise,
        outstandingBalancePaise: party.outstandingBalancePaise,
      },
      ipAddress,
      session,
    });

    return { supply: supply.toObject(), party: party.toObject() };
  });
}

async function recordPartyPayment(partyId, data, actor, ipAddress = '') {
  return runInTransaction(async (session) => {
    const partyQuery = Party.findById(partyId);
    if (session) partyQuery.session(session);
    const party = await partyQuery;
    if (!party) throw new ApiError(404, 'Party not found.');

    const created = await PartyPayment.create(
      [
        {
          partyId,
          date: data.date,
          month: data.date.slice(0, 7),
          amountPaise: data.amountPaise,
          method: data.method,
          reference: data.reference || '',
          notes: data.notes || '',
          recordedBy: actor.id,
        },
      ],
      session ? { session } : undefined
    );

    const payment = created[0];
    party.totalPaidPaise += data.amountPaise;
    party.outstandingBalancePaise =
      party.openingBalancePaise + party.totalSuppliedPaise - party.totalPaidPaise;
    await party.save(session ? { session } : undefined);

    await recordAudit({
      actor,
      action: 'PARTY_PAYMENT_RECORDED',
      entityType: 'PartyPayment',
      entityId: String(payment._id),
      after: {
        partyId: String(partyId),
        date: payment.date,
        amountPaise: data.amountPaise,
        method: payment.method,
        outstandingBalancePaise: party.outstandingBalancePaise,
      },
      ipAddress,
      session,
    });

    return { payment: payment.toObject(), party: party.toObject() };
  });
}

async function getPartyLedger(partyId, { from, to, month } = {}) {
  const party = await Party.findById(partyId).lean();
  if (!party) throw new ApiError(404, 'Party not found.');

  const [supplies, payments] = await Promise.all([
    GoodsSupply.find({ partyId }).sort({ date: 1, createdAt: 1 }).lean(),
    PartyPayment.find({ partyId }).sort({ date: 1, createdAt: 1 }).lean(),
  ]);

  const timeline = [
    ...supplies.map((s) => ({
      _id: s._id,
      type: 'SUPPLY',
      date: s.date,
      month: s.month,
      reference: s.challanNumber || '-',
      items: s.items,
      debitPaise: s.totalAmountPaise,
      creditPaise: 0,
      notes: s.notes || '',
      createdAt: s.createdAt,
    })),
    ...payments.map((p) => ({
      _id: p._id,
      type: 'PAYMENT',
      date: p.date,
      month: p.month,
      reference: p.reference || p.method,
      method: p.method,
      debitPaise: 0,
      creditPaise: p.amountPaise,
      notes: p.notes || '',
      createdAt: p.createdAt,
    })),
  ].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return new Date(a.createdAt) - new Date(b.createdAt);
  });

  // Compute running balance across full history, then apply optional date/month filters
  let runningBalancePaise = party.openingBalancePaise;
  const fullWithBalance = timeline.map((entry) => {
    runningBalancePaise += entry.debitPaise - entry.creditPaise;
    return {
      ...entry,
      runningBalancePaise,
    };
  });

  // Monthly summary across all transactions
  const monthlyMap = new Map();
  for (const entry of fullWithBalance) {
    if (!monthlyMap.has(entry.month)) {
      monthlyMap.set(entry.month, {
        month: entry.month,
        suppliedPaise: 0,
        paidPaise: 0,
        netChangePaise: 0,
      });
    }
    const m = monthlyMap.get(entry.month);
    m.suppliedPaise += entry.debitPaise;
    m.paidPaise += entry.creditPaise;
    m.netChangePaise += entry.debitPaise - entry.creditPaise;
  }

  let filteredTransactions = fullWithBalance;
  if (month) {
    filteredTransactions = filteredTransactions.filter((t) => t.month === month);
  } else {
    if (from) filteredTransactions = filteredTransactions.filter((t) => t.date >= from);
    if (to) filteredTransactions = filteredTransactions.filter((t) => t.date <= to);
  }

  return {
    party,
    transactions: filteredTransactions,
    monthlySummary: Array.from(monthlyMap.values()).sort((a, b) => b.month.localeCompare(a.month)),
  };
}

module.exports = {
  listParties,
  createParty,
  updateParty,
  recordGoodsSupply,
  recordPartyPayment,
  getPartyLedger,
};
