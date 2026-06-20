import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/announcement.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import validate from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.post('/', requireRole('admin'),
  validate([body('title').notEmpty(), body('body').notEmpty()]), ctrl.create);
router.put('/:id', requireRole('admin'), ctrl.update);
router.delete('/:id', requireRole('admin'), ctrl.remove);

export default router;
