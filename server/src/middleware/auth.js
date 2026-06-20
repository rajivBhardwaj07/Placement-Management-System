// Authentication: verify Bearer JWT, attach req.user (lean user doc).
import User from '../models/User.js';
import { verifyToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw ApiError.unauthorized('Authentication required');

  const decoded = verifyToken(token); // throws → caught by errorHandler (401)
  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) throw ApiError.unauthorized('Account not found or inactive');

  // Attach the essentials used by controllers/RBAC.
  req.user = user;
  next();
});

export default authenticate;
