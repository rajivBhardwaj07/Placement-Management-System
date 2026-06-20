// AI feature endpoints. Every output is advisory and human-reviewable.
// Results that are expensive are cached on the relevant document.
import StudentProfile from '../models/StudentProfile.js';
import Drive from '../models/Drive.js';
import Application from '../models/Application.js';
import Company from '../models/Company.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import * as ai from '../services/ai/aiService.js';
import * as P from '../services/ai/prompts.js';
import { eligibleDriveQuery } from '../services/eligibility.service.js';

// Reject AI calls cleanly when disabled so the client can fall back.
function ensureAI() {
  if (!ai.isEnabled()) throw new ApiError(503, 'AI features are currently disabled');
}

function profileSummary(p) {
  return [
    `Branch: ${p.branch}, Batch: ${p.batch}, CGPA: ${p.cgpa}, Backlogs: ${p.activeBacklogs}`,
    `Skills: ${(p.skills || []).join(', ')}`,
  ].join('\n');
}

async function ownProfile(req) {
  const p = await StudentProfile.findOne({ user: req.user._id }).select('+resumeText');
  if (!p) throw ApiError.notFound('Student profile not found');
  return p;
}

/** POST /ai/resume/parse — extract structured data from the student's resume. */
export const parseResume = asyncHandler(async (req, res) => {
  ensureAI();
  const p = await ownProfile(req);
  if (!p.resumeText) throw ApiError.badRequest('Upload a resume first');

  const { ok: good, data, error } = await ai.safeJSON(P.resumeParse(p.resumeText));
  if (!good) throw new ApiError(502, `AI parse failed: ${error}`);

  p.parsedResume = data;            // cache for review
  await p.save();
  return ok(res, data, 'Resume parsed — review before applying changes');
});

/** POST /ai/resume/apply — student accepts parsed fields into their profile. */
export const applyParsedResume = asyncHandler(async (req, res) => {
  const p = await ownProfile(req);
  const parsed = req.body.parsed || p.parsedResume;
  if (!parsed) throw ApiError.badRequest('Nothing to apply');
  if (Array.isArray(parsed.skills) && parsed.skills.length) {
    p.skills = Array.from(new Set([...(p.skills || []), ...parsed.skills])).slice(0, 50);
  }
  if (typeof parsed.cgpa === 'number' && parsed.cgpa >= 0 && parsed.cgpa <= 10) p.cgpa = parsed.cgpa;
  await p.save();
  return ok(res, p, 'Profile updated from parsed resume');
});

/** POST /ai/resume/score — ATS-style score + feedback (cached). */
export const scoreResume = asyncHandler(async (req, res) => {
  ensureAI();
  const p = await ownProfile(req);
  if (!p.resumeText) throw ApiError.badRequest('Upload a resume first');
  const targetRole = req.body.targetRole;

  const { ok: good, data, error } = await ai.safeJSON(P.resumeScore(p.resumeText, targetRole));
  if (!good) throw new ApiError(502, `AI scoring failed: ${error}`);

  p.resumeScore = { ...data, targetRole, generatedAt: new Date() };
  await p.save();
  return ok(res, p.resumeScore, 'Resume scored');
});

/** GET /ai/recommendations — rank eligible drives for the student by fit. */
export const recommendDrives = asyncHandler(async (req, res) => {
  ensureAI();
  const p = await ownProfile(req);
  const drives = await Drive.find(eligibleDriveQuery(p))
    .populate('company', 'name')
    .limit(25);
  if (!drives.length) return ok(res, { recommendations: [] }, 'No eligible drives to rank');

  const payload = drives.map((d) => ({
    id: String(d._id),
    title: d.title,
    company: d.company?.name,
    role: d.role,
    requirements: `${d.description} | min CGPA ${d.eligibility?.minCgpa}`,
  }));

  const { ok: good, data, error } = await ai.safeJSON(P.driveRecommend(profileSummary(p), payload));
  if (!good) throw new ApiError(502, `AI recommendation failed: ${error}`);

  // Join back drive details for the client.
  const byId = new Map(drives.map((d) => [String(d._id), d]));
  const recommendations = (data.recommendations || [])
    .map((r) => ({ ...r, drive: byId.get(r.driveId) }))
    .filter((r) => r.drive);
  return ok(res, { recommendations }, 'Recommended drives');
});

/** POST /ai/drives/:driveId/rank-applicants — advisory ranking for recruiter/admin. */
export const rankApplicants = asyncHandler(async (req, res) => {
  ensureAI();
  const drive = await Drive.findById(req.params.driveId);
  if (!drive) throw ApiError.notFound('Drive not found');
  if (req.user.role === 'company') {
    const company = await Company.findOne({ managedBy: req.user._id }).select('_id');
    if (!company || String(drive.company) !== String(company._id)) throw ApiError.forbidden('Not your drive');
  }

  const apps = await Application.find({ drive: drive._id })
    .populate({ path: 'student', select: 'skills cgpa branch' })
    .limit(50);
  if (!apps.length) return ok(res, { ranked: [] }, 'No applicants to rank');

  const payload = apps.map((a) => ({
    id: String(a._id),
    skills: a.student?.skills,
    cgpa: a.student?.cgpa,
    summary: `branch ${a.student?.branch}`,
  }));
  const jd = `${drive.title} ${drive.role}\n${drive.description}`;

  const { ok: good, data, error } = await ai.safeJSON(P.applicantRank(jd, payload));
  if (!good) throw new ApiError(502, `AI ranking failed: ${error}`);

  // Cache scores on applications (advisory; does not change status).
  const byId = new Map((data.ranked || []).map((r) => [r.applicationId, r]));
  await Promise.all(apps.map((a) => {
    const r = byId.get(String(a._id));
    if (!r) return null;
    a.aiMatchScore = r.score;
    a.aiSummary = r.summary;
    a.aiRankedAt = new Date();
    return a.save();
  }));

  return ok(res, { ranked: data.ranked }, 'Applicants ranked (advisory — confirm manually)');
});

/** POST /ai/jd/generate — draft a JD from bullet points (recruiter/admin). */
export const generateJD = asyncHandler(async (req, res) => {
  ensureAI();
  const { bullets, company, role, ctc } = req.body;
  if (!bullets) throw ApiError.badRequest('Provide a few bullet points');
  const { ok: good, data, error } = await ai.safeJSON(P.jdGenerate(bullets, { company, role, ctc }));
  if (!good) throw new ApiError(502, `AI JD generation failed: ${error}`);
  return ok(res, data, 'Draft JD generated — edit before posting');
});

/** POST /ai/interview-prep — mock questions + tips (student). */
export const interviewPrep = asyncHandler(async (req, res) => {
  ensureAI();
  const p = await ownProfile(req);
  const { role, company } = req.body;
  if (!role) throw ApiError.badRequest('Target role is required');
  const { ok: good, data, error } = await ai.safeJSON(P.interviewPrep(role, company, p.skills));
  if (!good) throw new ApiError(502, `AI interview prep failed: ${error}`);
  return ok(res, data, 'Interview prep generated');
});

/** POST /ai/skill-gap — prioritized learning plan (student). */
export const skillGap = asyncHandler(async (req, res) => {
  ensureAI();
  const p = await ownProfile(req);
  const { targetRole } = req.body;
  if (!targetRole) throw ApiError.badRequest('Target role is required');
  const { ok: good, data, error } = await ai.safeJSON(P.skillGap(p.skills, targetRole));
  if (!good) throw new ApiError(502, `AI skill-gap failed: ${error}`);
  return ok(res, data, 'Skill-gap analysis');
});

/** POST /ai/cover-letter — tailored draft for a drive (student, free text). */
export const coverLetter = asyncHandler(async (req, res) => {
  ensureAI();
  const p = await ownProfile(req);
  const drive = await Drive.findById(req.body.driveId).populate('company', 'name');
  if (!drive) throw ApiError.notFound('Drive not found');
  const driveSummary = `${drive.title} at ${drive.company?.name}: ${drive.description}`;
  try {
    const text = await ai.complete({
      ...P.coverLetter(profileSummary(p), driveSummary),
    });
    return ok(res, { coverLetter: text }, 'Draft cover letter — refine before sending');
  } catch (err) {
    throw new ApiError(502, `AI cover letter failed: ${err.message}`);
  }
});

/** POST /ai/chat — role-aware assistant grounded in the user's own data. */
export const chat = asyncHandler(async (req, res) => {
  ensureAI();
  const { question } = req.body;
  if (!question) throw ApiError.badRequest('Question is required');

  // Build grounded context from the user's role/data.
  let context = `Role: ${req.user.role}.`;
  if (req.user.role === 'student') {
    const p = await StudentProfile.findOne({ user: req.user._id });
    const apps = await Application.find({ student: p?._id }).populate('drive', 'title applicationDeadline');
    context += `\nProfile: ${p ? profileSummary(p) : 'none'}.`;
    context += `\nApplications: ${apps.map((a) => `${a.drive?.title}=${a.status}`).join('; ') || 'none'}.`;
  }

  try {
    const text = await ai.complete(P.chatbot(question, req.user.role, context));
    return ok(res, { answer: text }, 'Assistant reply');
  } catch (err) {
    throw new ApiError(502, `AI assistant failed: ${err.message}`);
  }
});

/** GET /ai/analytics-narrative — plain-English summary of placement stats (admin). */
export const analyticsNarrative = asyncHandler(async (req, res) => {
  ensureAI();
  const { placementStats } = await import('../services/analytics.service.js');
  const stats = await placementStats({ batch: req.query.batch });
  const { ok: good, data, error } = await ai.safeJSON(P.analyticsNarrative(stats));
  if (!good) throw new ApiError(502, `AI narrative failed: ${error}`);
  return ok(res, { ...data, stats }, 'Analytics narrative');
});

/** GET /ai/status — is AI enabled? (lets the client show/hide AI UI) */
export const status = asyncHandler(async (req, res) => {
  return ok(res, { enabled: ai.isEnabled() }, 'AI status');
});
