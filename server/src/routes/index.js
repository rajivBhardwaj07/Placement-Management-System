// Central API router. Sub-routers are mounted here as features are built.
import { Router } from 'express';

import authRoutes from './auth.routes.js';
import studentRoutes from './student.routes.js';
import companyRoutes from './company.routes.js';
import driveRoutes from './drive.routes.js';
import applicationRoutes from './application.routes.js';
import notificationRoutes from './notification.routes.js';
import announcementRoutes from './announcement.routes.js';
import adminRoutes from './admin.routes.js';
import aiRoutes from './ai.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/students', studentRoutes);
router.use('/companies', companyRoutes);
router.use('/drives', driveRoutes);
router.use('/applications', applicationRoutes);
router.use('/notifications', notificationRoutes);
router.use('/announcements', announcementRoutes);
router.use('/admin', adminRoutes);
router.use('/ai', aiRoutes);

export default router;
