import { Router } from 'express';
import * as ctrl from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  registerRules, loginRules, forgotRules, resetRules,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validate(registerRules), ctrl.register);
router.post('/login', validate(loginRules), ctrl.login);
router.get('/me', authenticate, ctrl.me);
router.post('/forgot-password', validate(forgotRules), ctrl.forgotPassword);
router.post('/reset-password', validate(resetRules), ctrl.resetPassword);

export default router;
