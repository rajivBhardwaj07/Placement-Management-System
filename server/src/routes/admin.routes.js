import { Router } from 'express';
import * as ctrl from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();
router.use(authenticate);

// TPO analytics + reports
router.get('/stats', requireRole('admin'), ctrl.stats);
router.get('/export/placements.csv', requireRole('admin'), ctrl.exportPlacements);

// User management
router.get('/users', requireRole('admin'), ctrl.listUsers);
router.patch('/users/:id/active', requireRole('admin'), ctrl.toggleUserActive);

// Role dashboards
router.get('/dashboard/company', requireRole('company'), ctrl.companyDashboard);
router.get('/dashboard/student', requireRole('student'), ctrl.studentDashboard);

export default router;
