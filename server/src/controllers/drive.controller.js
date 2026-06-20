// Placement drives / job postings. Role-aware listing + CRUD + rounds + eligibility info.
import Drive from '../models/Drive.js';
import Company from '../models/Company.js';
import Application from '../models/Application.js';
import StudentProfile from '../models/StudentProfile.js';
import { ApiError } from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';
import { checkEligibility, eligibleDriveQuery } from '../services/eligibility.service.js';
import { notifyEligibleStudents } from '../services/notification.service.js';

// The company a recruiter user is allowed to post for.
async function recruiterCompanyId(req) {
  const company = await Company.findOne({ managedBy: req.user._id });
  if (!company) throw ApiError.notFound('No company linked to this account');
  return company._id;
}

// Authorize write access to a drive (admin, or owning recruiter).
async function loadDriveForWrite(req) {
  const drive = await Drive.findById(req.params.id);
  if (!drive) throw ApiError.notFound('Drive not found');
  if (req.user.role === 'company') {
    const cid = await recruiterCompanyId(req);
    if (String(drive.company) !== String(cid)) {
      throw ApiError.forbidden('You can only manage your own drives');
    }
  }
  return drive;
}

/**
 * GET /drives — role-aware.
 *  - student: only eligible, open drives (pre-filtered) + `applied` flag
 *  - company: own drives
 *  - admin:   all drives
 */
export const listDrives = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
  let filter = {};

  if (req.user.role === 'student') {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) throw ApiError.notFound('Student profile not found');
    filter = eligibleDriveQuery(profile);
  } else if (req.user.role === 'company') {
    filter.company = await recruiterCompanyId(req);
    if (req.query.status) filter.status = req.query.status;
  } else {
    // admin
    if (req.query.status) filter.status = req.query.status;
    if (req.query.company) filter.company = req.query.company;
  }

  const [items, total] = await Promise.all([
    Drive.find(filter)
      .populate('company', 'name logoUrl sectors')
      .sort({ applicationDeadline: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Drive.countDocuments(filter),
  ]);

  // Annotate with the student's application state.
  let data = items;
  if (req.user.role === 'student') {
    const profile = await StudentProfile.findOne({ user: req.user._id }).select('_id');
    const apps = await Application.find({
      student: profile._id, drive: { $in: items.map((d) => d._id) },
    }).select('drive status');
    const byDrive = new Map(apps.map((a) => [String(a.drive), a.status]));
    data = items.map((d) => ({ ...d.toJSON(), applicationStatus: byDrive.get(String(d._id)) || null }));
  }

  return paginated(res, data, { page, limit, total }, 'Drives');
});

/** GET /drives/:id — detail. Students get an eligibility breakdown. */
export const getDrive = asyncHandler(async (req, res) => {
  const drive = await Drive.findById(req.params.id).populate('company', 'name logoUrl sectors description website');
  if (!drive) throw ApiError.notFound('Drive not found');

  const payload = drive.toJSON();
  if (req.user.role === 'student') {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    payload.eligibilityCheck = checkEligibility(profile, drive);
    const app = await Application.findOne({ student: profile._id, drive: drive._id }).select('status');
    payload.applicationStatus = app?.status || null;
  }
  return ok(res, payload);
});

/** POST /drives — admin or company. */
export const createDrive = asyncHandler(async (req, res) => {
  let companyId = req.body.company;
  if (req.user.role === 'company') companyId = await recruiterCompanyId(req);
  if (!companyId) throw ApiError.badRequest('Company is required');

  const drive = await Drive.create({
    company: companyId,
    title: req.body.title,
    role: req.body.role,
    description: req.body.description,
    location: req.body.location,
    jobType: req.body.jobType,
    ctc: req.body.ctc,
    stipend: req.body.stipend,
    eligibility: req.body.eligibility,
    rounds: req.body.rounds,
    applicationDeadline: req.body.applicationDeadline,
    status: req.body.status || 'open',
    createdBy: req.user._id,
  });

  // Fire-and-forget: notify newly-eligible students (non-blocking, never breaks the request).
  if (drive.status === 'open') {
    notifyEligibleStudents(drive).catch(() => {});
  }

  return created(res, drive, 'Drive created');
});

/** PUT /drives/:id */
export const updateDrive = asyncHandler(async (req, res) => {
  const drive = await loadDriveForWrite(req);
  const fields = [
    'title', 'role', 'description', 'location', 'jobType', 'ctc', 'stipend',
    'eligibility', 'rounds', 'applicationDeadline', 'status',
  ];
  for (const f of fields) if (req.body[f] !== undefined) drive[f] = req.body[f];
  await drive.save();
  return ok(res, drive, 'Drive updated');
});

/** DELETE /drives/:id — admin or owning recruiter. */
export const deleteDrive = asyncHandler(async (req, res) => {
  const drive = await loadDriveForWrite(req);
  const appCount = await Application.countDocuments({ drive: drive._id });
  if (appCount > 0) {
    // Don't destroy data with applications — close instead.
    drive.status = 'closed';
    await drive.save();
    return ok(res, drive, 'Drive has applications; closed instead of deleted');
  }
  await drive.deleteOne();
  return ok(res, null, 'Drive deleted');
});
