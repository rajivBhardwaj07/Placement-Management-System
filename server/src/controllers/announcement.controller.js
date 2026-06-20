// Announcements: TPO posts global or targeted (branch/batch) messages.
import Announcement from '../models/Announcement.js';
import StudentProfile from '../models/StudentProfile.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { notify } from '../services/notification.service.js';

/** GET /announcements — role-aware. Students see only those targeting them. */
export const list = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));

  let filter = {};
  if (req.user.role === 'student') {
    const profile = await StudentProfile.findOne({ user: req.user._id }).select('branch batch');
    filter = {
      $and: [
        { $or: [{ targetBranches: { $size: 0 } }, { targetBranches: profile?.branch }] },
        { $or: [{ targetBatches: { $size: 0 } }, { targetBatches: profile?.batch }] },
      ],
    };
  }

  const [items, total] = await Promise.all([
    Announcement.find(filter)
      .populate('createdBy', 'name')
      .sort({ pinned: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Announcement.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total }, 'Announcements');
});

/** POST /announcements — admin only; notifies targeted students. */
export const create = asyncHandler(async (req, res) => {
  const { title, body, targetBranches = [], targetBatches = [], pinned = false } = req.body;
  const ann = await Announcement.create({
    title, body, targetBranches, targetBatches, pinned, createdBy: req.user._id,
  });

  // Notify targeted students (best-effort, non-blocking).
  const studentFilter = {};
  if (targetBranches.length) studentFilter.branch = { $in: targetBranches };
  if (targetBatches.length) studentFilter.batch = { $in: targetBatches };
  StudentProfile.find(studentFilter).select('user').then((profiles) => {
    profiles.forEach((p) =>
      notify(p.user, {
        type: 'announcement',
        title: `📢 ${title}`,
        body: body.slice(0, 160),
        link: '/student/announcements',
      })
    );
  }).catch(() => {});

  return created(res, ann, 'Announcement posted');
});

/** PUT /announcements/:id — admin. */
export const update = asyncHandler(async (req, res) => {
  const ann = await Announcement.findById(req.params.id);
  if (!ann) throw ApiError.notFound('Announcement not found');
  ['title', 'body', 'targetBranches', 'targetBatches', 'pinned'].forEach((f) => {
    if (req.body[f] !== undefined) ann[f] = req.body[f];
  });
  await ann.save();
  return ok(res, ann, 'Announcement updated');
});

/** DELETE /announcements/:id — admin. */
export const remove = asyncHandler(async (req, res) => {
  const ann = await Announcement.findByIdAndDelete(req.params.id);
  if (!ann) throw ApiError.notFound('Announcement not found');
  return ok(res, null, 'Announcement deleted');
});
