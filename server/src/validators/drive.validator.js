import { body } from 'express-validator';

export const createDriveRules = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('applicationDeadline').isISO8601().withMessage('Valid deadline date required'),
  body('ctc').optional().isFloat({ min: 0 }),
  body('jobType').optional().isIn(['full_time', 'internship', 'internship_ppo']),
  body('eligibility.minCgpa').optional().isFloat({ min: 0, max: 10 }),
  body('eligibility.maxBacklogs').optional().isInt({ min: 0 }),
  body('eligibility.allowedBranches').optional().isArray(),
  body('eligibility.allowedBatches').optional().isArray(),
  body('rounds').optional().isArray(),
];

export const updateDriveRules = [
  body('applicationDeadline').optional().isISO8601(),
  body('ctc').optional().isFloat({ min: 0 }),
  body('status').optional().isIn(['draft', 'open', 'closed', 'completed']),
  body('eligibility.minCgpa').optional().isFloat({ min: 0, max: 10 }),
];
