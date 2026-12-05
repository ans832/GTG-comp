const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { ROLES } = require('../config/constants');
const Admin = require('../models/Admin');
const Worker = require('../models/Worker');
const ApiError = require('../utils/ApiError');
const { recordAudit } = require('./audit.service');

function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function sanitizeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    username: user.username,
    role: user.role,
    employeeCode: user.employeeCode || null,
    isActive: user.isActive,
  };
}

async function login({ username, password, role, ipAddress = '' }) {
  const normalizedUsername = username.trim().toLowerCase();
  let account = null;

  if (role === ROLES.ADMIN) {
    account = await Admin.findOne({ username: normalizedUsername }).select('+passwordHash');
  } else if (role === ROLES.WORKER) {
    account = await Worker.findOne({ username: normalizedUsername }).select('+passwordHash');
  } else {
    account = await Admin.findOne({ username: normalizedUsername }).select('+passwordHash');
    if (!account) {
      account = await Worker.findOne({ username: normalizedUsername }).select('+passwordHash');
    }
  }

  if (!account) {
    throw new ApiError(401, 'Invalid username or password.');
  }

  if (!account.isActive) {
    throw new ApiError(403, 'This account has been deactivated. Contact the administrator.');
  }

  const isMatch = await account.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid username or password.');
  }

  account.lastLoginAt = new Date();
  await account.save();

  const user = sanitizeUser(account);
  const token = signToken(account);

  await recordAudit({
    actor: user,
    action: 'USER_LOGIN',
    entityType: account.role === ROLES.ADMIN ? 'Admin' : 'Worker',
    entityId: user.id,
    ipAddress,
  });

  return { user, token };
}

async function getProfile(user) {
  const Model = user.role === ROLES.ADMIN ? Admin : Worker;
  const account = await Model.findById(user.id).lean();
  if (!account || !account.isActive) {
    throw new ApiError(401, 'Account not found or inactive.');
  }
  return sanitizeUser(account);
}

async function changePassword({ user, currentPassword, newPassword, ipAddress = '' }) {
  const Model = user.role === ROLES.ADMIN ? Admin : Worker;
  const account = await Model.findById(user.id).select('+passwordHash');
  if (!account || !account.isActive) {
    throw new ApiError(404, 'Account not found.');
  }

  const isMatch = await account.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  account.passwordHash = await bcrypt.hash(newPassword, 12);
  await account.save();

  await recordAudit({
    actor: user,
    action: 'PASSWORD_CHANGED',
    entityType: user.role === ROLES.ADMIN ? 'Admin' : 'Worker',
    entityId: user.id,
    ipAddress,
  });
}

module.exports = {
  login,
  getProfile,
  changePassword,
  getCookieOptions,
};
