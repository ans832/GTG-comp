const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const env = require('../config/env');
const { ROLES } = require('../config/constants');
const Admin = require('../models/Admin');
const Worker = require('../models/Worker');
const ApiError = require('../utils/ApiError');

/**
 * Verifies JWT stored in HTTP-only cookie and attaches req.user.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.COOKIE_NAME];
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Session expired or invalid. Please log in again.');
  }

  if (!payload || !payload.sub || !payload.role) {
    throw new ApiError(401, 'Invalid authentication token.');
  }

  let user = null;
  if (payload.role === ROLES.ADMIN) {
    user = await Admin.findById(payload.sub).lean();
  } else if (payload.role === ROLES.WORKER) {
    user = await Worker.findById(payload.sub).lean();
  }

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account is inactive or no longer exists.');
  }

  req.user = {
    id: String(user._id),
    role: user.role,
    name: user.name,
    username: user.username,
    employeeCode: user.employeeCode || null,
  };

  next();
});

/**
 * Restricts route access to specified roles.
 */
function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    return next();
  };
}

/**
 * Allows Admin to access any workerId, or Worker to access ONLY their own workerId.
 */
function requireSelfOrAdmin(paramName = 'workerId') {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (req.user.role === ROLES.ADMIN) {
      return next();
    }
    const requestedId = req.params[paramName];
    if (!requestedId || requestedId !== req.user.id) {
      return next(new ApiError(403, 'Access denied: you can only view your own records.'));
    }
    return next();
  };
}

module.exports = {
  authenticate,
  requireRole,
  requireSelfOrAdmin,
};
