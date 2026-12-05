const { z } = require('zod');
const { ROLES } = require('../config/constants');

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required').max(60),
  password: z.string().min(1, 'Password is required').max(128),
  role: z.enum([ROLES.ADMIN, ROLES.WORKER]).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(6, 'New password must be at least 6 characters')
    .max(128, 'New password is too long'),
});

module.exports = {
  loginSchema,
  changePasswordSchema,
};
