import { Router } from 'express';
import * as ctrl from '../controllers/company.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import validate from '../middleware/validate.js';
import { uploadLogo } from '../middleware/upload.js';
import { createCompanyRules, updateCompanyRules } from '../validators/company.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', requireRole('admin', 'company', 'student'), ctrl.listCompanies);
router.get('/me', requireRole('company'), ctrl.getMyCompany);
router.get('/:id', requireRole('admin', 'company', 'student'), ctrl.getCompany);

router.post('/', requireRole('admin'), validate(createCompanyRules), ctrl.createCompany);
router.put('/:id', requireRole('admin', 'company'), validate(updateCompanyRules), ctrl.updateCompany);
router.post('/:id/logo', requireRole('admin', 'company'), uploadLogo, ctrl.uploadLogo);
router.delete('/:id', requireRole('admin'), ctrl.deactivateCompany);

export default router;
