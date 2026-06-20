// Runs express-validator chains and short-circuits on failure with a 400.
import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

export const validate = (chains) => [
  ...chains,
  (req, _res, next) => {
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
    next(new ApiError(400, 'Validation failed', details));
  },
];

export default validate;
