const asyncHandler = require('express-async-handler');
const partyService = require('../services/party.service');

const listParties = asyncHandler(async (req, res) => {
  const data = await partyService.listParties(req.validated.query);
  res.status(200).json({ success: true, data });
});

const createParty = asyncHandler(async (req, res) => {
  const party = await partyService.createParty(req.validated.body, req.user, req.ip);
  res.status(201).json({
    success: true,
    message: 'Party created successfully.',
    data: { party },
  });
});

const updateParty = asyncHandler(async (req, res) => {
  const party = await partyService.updateParty(
    req.validated.params.id,
    req.validated.body,
    req.user,
    req.ip
  );
  res.status(200).json({
    success: true,
    message: 'Party updated successfully.',
    data: { party },
  });
});

const getLedger = asyncHandler(async (req, res) => {
  const data = await partyService.getPartyLedger(req.validated.params.id, req.validated.query);
  res.status(200).json({ success: true, data });
});

const recordSupply = asyncHandler(async (req, res) => {
  const data = await partyService.recordGoodsSupply(
    req.validated.params.id,
    req.validated.body,
    req.user,
    req.ip
  );
  res.status(201).json({
    success: true,
    message: 'Goods supply recorded successfully.',
    data,
  });
});

const recordPayment = asyncHandler(async (req, res) => {
  const data = await partyService.recordPartyPayment(
    req.validated.params.id,
    req.validated.body,
    req.user,
    req.ip
  );
  res.status(201).json({
    success: true,
    message: 'Party payment recorded successfully.',
    data,
  });
});

module.exports = {
  listParties,
  createParty,
  updateParty,
  getLedger,
  recordSupply,
  recordPayment,
};
