import { Router } from 'express';
import * as ctrl from '../controllers/drive.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import validate from '../middleware/validate.js';
import { createDriveRules, updateDriveRules } from '../validators/drive.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.listDrives);              // role-aware inside controller
router.get('/:id', ctrl.getDrive);

router.post('/', requireRole('admin', 'company'), validate(createDriveRules), ctrl.createDrive);
router.put('/:id', requireRole('admin', 'company'), validate(updateDriveRules), ctrl.updateDrive);
router.delete('/:id', requireRole('admin', 'company'), ctrl.deleteDrive);

export default router;
