// Applications: apply, track, and move through the status pipeline + round results.
import Application, { APPLICATION_STATUS } from '../models/Application.js';
import Drive from '../models/Drive.js';
import StudentProfile from '../models/StudentProfile.js';
import Company from '../models/Company.js';
import { ApiError } from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';
import { checkEligibility } from '../services/eligibility.service.js';
import { notify } from '../services/notification.service.js';

// Allowed forward/backward transitions in the pipeline.
const TRANSITIONS = {
  applied: ['shortlisted', 'rejected'],
  shortlisted: ['interview', 'rejected'],
  interview: ['selected', 'rejected'],
  selected: [],            // terminal (offer made)
  rejected: ['applied'],   // allow re-open if rejected by mistake
};

// Ensure the acting recruiter owns the drive's company.
async function assertCanManage(req, application) {
  if (req.user.role === 'admin') return;
  const company = await Company.findOne({ managedBy: req.user._id }).select('_id');
  if (!company || String(application.company) !== String(company._id)) {
    throw ApiError.forbidden('You can only manage applicants for your own drives');
  }
}

/** POST /applications — student applies to a drive (?driveId in body). */
export const apply = asyncHandler(async (req, res) => {
  const { driveId } = req.body;
  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) throw ApiError.notFound('Complete your profile before applying');

  const drive = await Drive.findById(driveId);
  if (!drive) throw ApiError.notFound('Drive not found');
  if (!drive.isAcceptingApplications) throw ApiError.badRequest('This drive is not accepting applications');

  // Server-side eligibility — never trust the client.
  const { eligible, reasons } = checkEligibility(profile, drive);
  if (!eligible) throw ApiError.forbidden(`Not eligible: ${reasons.join('; ')}`);

  // One application per {student, drive} — unique index also guards this.
  const existing = await Application.findOne({ student: profile._id, drive: drive._id });
  if (existing) throw ApiError.conflict('You have already applied to this drive');

  const application = await Application.create({
    student: profile._id,
    drive: drive._id,
    company: drive.company,
    status: 'applied',
    statusHistory: [{ status: 'applied', at: new Date(), by: req.user._id }],
  });

  return created(res, application, 'Application submitted');
});

/** GET /applications/me — student's own applications with drive/company info. */
export const myApplications = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ user: req.user._id }).select('_id');
  if (!profile) throw ApiError.notFound('Student profile not found');

  const apps = await Application.find({ student: profile._id })
    .populate({ path: 'drive', select: 'title role ctc applicationDeadline status rounds' })
    .populate('company', 'name logoUrl')
    .sort({ createdAt: -1 });
  return ok(res, apps, 'My applications');
});

/** GET /applications/drive/:driveId — applicants for a drive (admin/company). */
export const applicantsForDrive = asyncHandler(async (req, res) => {
  const drive = await Drive.findById(req.params.driveId);
  if (!drive) throw ApiError.notFound('Drive not found');

  // Authorize: company may only view its own drive's applicants.
  if (req.user.role === 'company') {
    const company = await Company.findOne({ managedBy: req.user._id }).select('_id');
    if (!company || String(drive.company) !== String(company._id)) {
      throw ApiError.forbidden('Not your drive');
    }
  }

  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit || '50', 10)));
  const filter = { drive: drive._id };
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    Application.find(filter)
      .populate({ path: 'student', populate: { path: 'user', select: 'name email' } })
      .sort({ aiMatchScore: -1, createdAt: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total }, 'Applicants');
});

/** GET /applications/:id */
export const getApplication = asyncHandler(async (req, res) => {
  const app = await Application.findById(req.params.id)
    .populate({ path: 'student', populate: { path: 'user', select: 'name email' } })
    .populate('drive')
    .populate('company', 'name logoUrl');
  if (!app) throw ApiError.notFound('Application not found');

  // Students may only see their own.
  if (req.user.role === 'student') {
    const profile = await StudentProfile.findOne({ user: req.user._id }).select('_id');
    if (String(app.student._id) !== String(profile._id)) throw ApiError.forbidden();
  } else {
    await assertCanManage(req, app);
  }
  return ok(res, app);
});

/** PATCH /applications/:id/status — recruiter/admin moves the pipeline. */
export const updateStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  if (!APPLICATION_STATUS.includes(status)) throw ApiError.badRequest('Invalid status');

  const app = await Application.findById(req.params.id);
  if (!app) throw ApiError.notFound('Application not found');
  await assertCanManage(req, app);

  const allowed = TRANSITIONS[app.status] || [];
  if (status !== app.status && !allowed.includes(status)) {
    throw ApiError.badRequest(`Cannot move from ${app.status} to ${status}`);
  }

  app.status = status;
  app.statusHistory.push({ status, at: new Date(), by: req.user._id, note });

  // Side effect: a 'selected' application marks the student as placed.
  if (status === 'selected') {
    const drive = await Drive.findById(app.drive);
    await StudentProfile.findByIdAndUpdate(app.student, {
      placementStatus: 'placed',
      placedAt: { company: app.company, drive: app.drive, ctc: drive?.ctc, date: new Date() },
    });
  }
  await app.save();

  // Notify the student of the change.
  const profile = await StudentProfile.findById(app.student).select('user');
  if (profile) {
    notify(profile.user, {
      type: 'status_change',
      title: `Application update: ${status}`,
      body: note || `Your application status changed to "${status}".`,
      link: '/student/applications',
      email: true,
    }).catch(() => {});
  }

  return ok(res, app, 'Status updated');
});

/** PATCH /applications/:id/round — record a per-round result. */
export const updateRoundResult = asyncHandler(async (req, res) => {
  const { roundId, roundName, result, feedback } = req.body;
  const app = await Application.findById(req.params.id);
  if (!app) throw ApiError.notFound('Application not found');
  await assertCanManage(req, app);

  const existing = app.roundResults.find((r) => String(r.round) === String(roundId));
  if (existing) {
    existing.result = result;
    existing.feedback = feedback;
    existing.evaluatedAt = new Date();
  } else {
    app.roundResults.push({ round: roundId, roundName, result, feedback, evaluatedAt: new Date() });
  }
  await app.save();
  return ok(res, app, 'Round result saved');
});

/** DELETE /applications/:id — student withdraws (only before shortlisting). */
export const withdraw = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ user: req.user._id }).select('_id');
  const app = await Application.findById(req.params.id);
  if (!app) throw ApiError.notFound('Application not found');
  if (String(app.student) !== String(profile._id)) throw ApiError.forbidden();
  if (app.status !== 'applied') throw ApiError.badRequest('Cannot withdraw after shortlisting');
  await app.deleteOne();
  return ok(res, null, 'Application withdrawn');
});
