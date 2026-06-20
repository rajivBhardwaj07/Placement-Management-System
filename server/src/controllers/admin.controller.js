// Admin/TPO: analytics dashboard, user management, CSV export.
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Application from '../models/Application.js';
import Drive from '../models/Drive.js';
import Company from '../models/Company.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok, paginated } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { placementStats, placementRows } from '../services/analytics.service.js';
import { toCsv } from '../utils/csv.js';

/** GET /admin/stats — TPO dashboard analytics. */
export const stats = asyncHandler(async (req, res) => {
  const data = await placementStats({ batch: req.query.batch });
  return ok(res, data, 'Placement statistics');
});

/** GET /admin/export/placements.csv — download placement report. */
export const exportPlacements = asyncHandler(async (req, res) => {
  const rows = await placementRows({ batch: req.query.batch });
  const csv = toCsv(rows, [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'rollNumber', header: 'Roll Number' },
    { key: 'branch', header: 'Branch' },
    { key: 'batch', header: 'Batch' },
    { key: 'cgpa', header: 'CGPA' },
    { key: 'backlogs', header: 'Backlogs' },
    { key: 'status', header: 'Status' },
    { key: 'company', header: 'Company' },
    { key: 'ctc', header: 'CTC (LPA)' },
  ]);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="placements.csv"');
  return res.status(200).send(csv);
});

/** GET /admin/users — list all users (filter by role). */
export const listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) {
    const re = new RegExp(req.query.q.trim(), 'i');
    filter.$or = [{ name: re }, { email: re }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total }, 'Users');
});

/** PATCH /admin/users/:id/active — activate/deactivate an account. */
export const toggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (String(user._id) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot deactivate your own account');
  }
  user.isActive = req.body.isActive ?? !user.isActive;
  await user.save();
  return ok(res, user, `User ${user.isActive ? 'activated' : 'deactivated'}`);
});

/** GET /admin/dashboard/company — recruiter dashboard summary. */
export const companyDashboard = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ managedBy: req.user._id });
  if (!company) throw ApiError.notFound('No company linked to this account');

  const [drives, openDrives, totalApplicants, selected, byStatus] = await Promise.all([
    Drive.countDocuments({ company: company._id }),
    Drive.countDocuments({ company: company._id, status: 'open' }),
    Application.countDocuments({ company: company._id }),
    Application.countDocuments({ company: company._id, status: 'selected' }),
    Application.aggregate([
      { $match: { company: company._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  return ok(res, {
    company: { id: company._id, name: company.name },
    drives, openDrives, totalApplicants, selected,
    applicationsByStatus: byStatus.map((s) => ({ status: s._id, count: s.count })),
  }, 'Company dashboard');
});

/** GET /admin/dashboard/student — student dashboard summary. */
export const studentDashboard = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) throw ApiError.notFound('Student profile not found');

  const byStatus = await Application.aggregate([
    { $match: { student: profile._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const totalApplications = byStatus.reduce((a, s) => a + s.count, 0);

  return ok(res, {
    placementStatus: profile.placementStatus,
    cgpa: profile.cgpa,
    resumeUploaded: !!profile.resumeUrl,
    resumeScore: profile.resumeScore?.score ?? null,
    totalApplications,
    applicationsByStatus: byStatus.map((s) => ({ status: s._id, count: s.count })),
  }, 'Student dashboard');
});
