import { Router } from 'express';
import * as ctrl from '../controllers/student.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import validate from '../middleware/validate.js';
import { uploadResume } from '../middleware/upload.js';
import { updateProfileRules } from '../validators/student.validator.js';

const router = Router();
router.use(authenticate);

// Student self-service
router.get('/me', requireRole('student'), ctrl.getMyProfile);
router.put('/me', requireRole('student'), validate(updateProfileRules), ctrl.updateMyProfile);
router.post('/me/resume', requireRole('student'), uploadResume, ctrl.uploadResume);

// Admin / company browse
router.get('/', requireRole('admin', 'company'), ctrl.listStudents);
router.get('/:id', requireRole('admin', 'company'), ctrl.getStudentById);

export default router;
