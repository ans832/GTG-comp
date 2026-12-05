const asyncHandler = require('express-async-handler');
const env = require('../config/env');
const authService = require('../services/auth.service');

const login = asyncHandler(async (req, res) => {
  const { username, password, role } = req.validated.body;
  const { user, token } = await authService.login({
    username,
    password,
    role,
    ipAddress: req.ip,
  });

  res.cookie(env.COOKIE_NAME, token, authService.getCookieOptions());
  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: { user },
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user);
  res.status(200).json({
    success: true,
    data: { user },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.validated.body;
  await authService.changePassword({
    user: req.user,
    currentPassword,
    newPassword,
    ipAddress: req.ip,
  });
  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});

module.exports = {
  login,
  logout,
  me,
  changePassword,
};
