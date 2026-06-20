// Auth: register, login, me, forgot/reset password.
import crypto from 'crypto';

import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Company from '../models/Company.js';
import { signToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok, created } from '../utils/apiResponse.js';
import env from '../config/env.js';
import { sendEmail } from '../services/email.service.js';

function issue(res, user, status = 200) {
  const token = signToken({ id: user._id, role: user.role });
  const send = status === 201 ? created : ok;
  return send(res, { token, user: user.toJSON() }, 'Success');
}

/**
 * POST /auth/register
 * Self-registration is allowed for students (and companies). Admins are seeded.
 * Creates the matching profile (StudentProfile / Company) in a transaction-ish flow.
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'student' } = req.body;

  if (!['student', 'company'].includes(role)) {
    throw ApiError.badRequest('Self-registration is only allowed for student or company');
  }

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw ApiError.conflict('Email already registered');

  const user = new User({ name, email, role, password });

  if (role === 'student') {
    const profile = await StudentProfile.create({ user: user._id, batch: req.body.batch });
    user.studentProfile = profile._id;
  } else if (role === 'company') {
    const company = await Company.create({
      name: req.body.companyName || name,
      hrEmail: email,
      hrName: name,
      managedBy: user._id,
    });
    user.company = company._id;
  }
  await user.save();

  return issue(res, user, 201);
});

/** POST /auth/login */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (!user.isActive) throw ApiError.forbidden('Account is deactivated');
  return issue(res, user);
});

/** GET /auth/me — current user (+ populated profile refs). */
export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('studentProfile')
    .populate('company');
  return ok(res, { user: user.toJSON() }, 'Current user');
});

/** POST /auth/forgot-password — emails a reset link (stubbed in dev). */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });
  // Always respond 200 to avoid leaking which emails exist.
  if (user) {
    const raw = user.createResetToken();
    await user.save({ validateBeforeSave: false });
    const link = `${env.clientUrl}/reset-password?token=${raw}&email=${encodeURIComponent(email)}`;
    await sendEmail({
      to: email,
      subject: 'Reset your Placement Portal password',
      text: `Reset your password (valid 1 hour): ${link}`,
    });
  }
  return ok(res, null, 'If that email exists, a reset link has been sent');
});

/** POST /auth/reset-password — consumes the token and sets a new password. */
export const resetPassword = asyncHandler(async (req, res) => {
  const { email, token, password } = req.body;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    email: email.toLowerCase(),
    resetTokenHash: tokenHash,
    resetTokenExpires: { $gt: Date.now() },
  }).select('+resetTokenHash +resetTokenExpires');

  if (!user) throw ApiError.badRequest('Invalid or expired reset token');

  user.password = password;
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();

  return ok(res, null, 'Password updated — you can now sign in');
});
