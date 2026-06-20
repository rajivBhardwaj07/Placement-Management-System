import { body } from 'express-validator';

export const updateProfileRules = [
  body('cgpa').optional().isFloat({ min: 0, max: 10 }).withMessage('CGPA must be 0–10'),
  body('activeBacklogs').optional().isInt({ min: 0 }).withMessage('Backlogs must be ≥ 0'),
  body('batch').optional().isInt({ min: 2000, max: 2100 }).withMessage('Invalid batch year'),
  body('skills').optional().isArray().withMessage('Skills must be an array'),
  body('phone').optional().isString(),
  body('links').optional().isObject(),
];
