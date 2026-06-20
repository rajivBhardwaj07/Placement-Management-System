import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/application.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import validate from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

// Student
router.post('/', requireRole('student'),
  validate([body('driveId').notEmpty().withMessage('driveId is required')]), ctrl.apply);
router.get('/me', requireRole('student'), ctrl.myApplications);
router.delete('/:id', requireRole('student'), ctrl.withdraw);

// Admin / company
router.get('/drive/:driveId', requireRole('admin', 'company'), ctrl.applicantsForDrive);
router.patch('/:id/status', requireRole('admin', 'company'),
  validate([body('status').notEmpty()]), ctrl.updateStatus);
router.patch('/:id/round', requireRole('admin', 'company'), ctrl.updateRoundResult);

// Shared (auth + ownership checked in controller)
router.get('/:id', ctrl.getApplication);

export default router;
