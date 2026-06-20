// AI feature routes. Every output is advisory and human-reviewed.
import { Router } from 'express';
import * as ctrl from '../controllers/ai.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();
router.use(authenticate);

router.get('/status', ctrl.status);

// Student-facing
router.post('/resume/parse', requireRole('student'), ctrl.parseResume);
router.post('/resume/apply', requireRole('student'), ctrl.applyParsedResume);
router.post('/resume/score', requireRole('student'), ctrl.scoreResume);
router.get('/recommendations', requireRole('student'), ctrl.recommendDrives);
router.post('/interview-prep', requireRole('student'), ctrl.interviewPrep);
router.post('/skill-gap', requireRole('student'), ctrl.skillGap);
router.post('/cover-letter', requireRole('student'), ctrl.coverLetter);

// Recruiter / admin
router.post('/drives/:driveId/rank-applicants', requireRole('admin', 'company'), ctrl.rankApplicants);
router.post('/jd/generate', requireRole('admin', 'company'), ctrl.generateJD);
router.get('/analytics-narrative', requireRole('admin'), ctrl.analyticsNarrative);

// Shared assistant (role-aware inside controller)
router.post('/chat', ctrl.chat);

export default router;
