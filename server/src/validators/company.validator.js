import { body } from 'express-validator';

export const createCompanyRules = [
  body('name').trim().notEmpty().withMessage('Company name is required'),
  body('hrEmail').optional().isEmail().withMessage('Invalid HR email'),
  body('sectors').optional().isArray(),
  body('recruiterEmail').optional().isEmail().withMessage('Invalid recruiter email'),
  body('recruiterPassword').optional().isLength({ min: 6 }),
];

export const updateCompanyRules = [
  body('name').optional().trim().notEmpty(),
  body('hrEmail').optional().isEmail(),
  body('sectors').optional().isArray(),
];
