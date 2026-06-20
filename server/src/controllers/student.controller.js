// Student profiles: own profile read/update, resume upload, and admin/company listing.
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import { ApiError } from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok, paginated } from '../utils/apiResponse.js';
import { publicUrl, absolutePathFromUrl, removeFile } from '../services/storage.service.js';
import { extractPdfText } from '../utils/pdf.js';

// Resolve the StudentProfile for the logged-in student user.
async function ownProfile(req) {
  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) throw ApiError.notFound('Student profile not found');
  return profile;
}

/** GET /students/me */
export const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ user: req.user._id }).populate('user', 'name email');
  if (!profile) throw ApiError.notFound('Student profile not found');
  return ok(res, profile);
});

/** PUT /students/me — student edits own profile. */
export const updateMyProfile = asyncHandler(async (req, res) => {
  const profile = await ownProfile(req);
  const editable = [
    'rollNumber', 'phone', 'branch', 'batch', 'cgpa', 'activeBacklogs', 'skills', 'links',
  ];
  for (const key of editable) {
    if (req.body[key] !== undefined) profile[key] = req.body[key];
  }
  await profile.save();
  return ok(res, profile, 'Profile updated');
});

/** POST /students/me/resume — upload resume (PDF), extract text for AI use. */
export const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No resume file uploaded');
  const profile = await ownProfile(req);

  // Replace any previous resume file.
  if (profile.resumeUrl) removeFile(profile.resumeUrl);

  profile.resumeUrl = publicUrl(req.file.path);

  // Extract text now so AI features (parse/score) can use it without re-reading the file.
  const text = await extractPdfText(absolutePathFromUrl(profile.resumeUrl));
  profile.resumeText = text;
  // New resume invalidates cached AI resume score.
  profile.resumeScore = undefined;
  await profile.save();

  return ok(res, { resumeUrl: profile.resumeUrl, textLength: text.length }, 'Resume uploaded');
});

/**
 * GET /students — list students (admin, or company viewing applicants context).
 * Supports ?page&limit&branch&batch&placementStatus&q
 */
export const listStudents = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
  const filter = {};
  if (req.query.branch) filter.branch = req.query.branch;
  if (req.query.batch) filter.batch = parseInt(req.query.batch, 10);
  if (req.query.placementStatus) filter.placementStatus = req.query.placementStatus;

  // Optional text search on name/email via the linked user.
  let userIds;
  if (req.query.q) {
    const re = new RegExp(req.query.q.trim(), 'i');
    const users = await User.find({ role: 'student', $or: [{ name: re }, { email: re }] }).select('_id');
    userIds = users.map((u) => u._id);
    filter.user = { $in: userIds };
  }

  const [items, total] = await Promise.all([
    StudentProfile.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    StudentProfile.countDocuments(filter),
  ]);

  return paginated(res, items, { page, limit, total }, 'Students');
});

/** GET /students/:id — view a single student profile (admin/company). */
export const getStudentById = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findById(req.params.id).populate('user', 'name email');
  if (!profile) throw ApiError.notFound('Student not found');
  return ok(res, profile);
});
