// Role-based access control. Use after `authenticate`.
import { ApiError } from '../utils/ApiError.js';

// requireRole('admin') or requireRole('admin', 'company')
export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) {
    return next(ApiError.forbidden('You do not have permission for this action'));
  }
  next();
};

export default requireRole;
