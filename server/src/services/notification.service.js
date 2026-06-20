// Notification service: creates in-app notifications and (optionally) emails.
// All functions are best-effort and must never throw into the request flow.
import Notification from '../models/Notification.js';
import StudentProfile from '../models/StudentProfile.js';
import User from '../models/User.js';
import { sendEmail } from './email.service.js';
import logger from '../utils/logger.js';

/** Create one in-app notification (and optional email). */
export async function notify(userId, { type, title, body, link, email }) {
  try {
    const n = await Notification.create({ user: userId, type, title, body, link });
    if (email) {
      const user = await User.findById(userId).select('email');
      if (user) sendEmail({ to: user.email, subject: title, text: body }).catch(() => {});
    }
    return n;
  } catch (err) {
    logger.error(`[notify] failed: ${err.message}`);
    return null;
  }
}

/** Notify all students who are eligible for a newly-opened drive. */
export async function notifyEligibleStudents(drive) {
  try {
    // Find profiles matching the drive's eligibility, then their user ids.
    const profiles = await StudentProfile.find(buildProfileFilterFromDrive(drive)).select('user');
    const link = `/student/drives/${drive._id}`;
    await Promise.all(
      profiles.map((p) =>
        notify(p.user, {
          type: 'drive_eligible',
          title: `New eligible drive: ${drive.title}`,
          body: 'You meet the eligibility criteria. Check details and apply before the deadline.',
          link,
        })
      )
    );
    logger.info(`[notify] drive ${drive._id}: notified ${profiles.length} eligible students`);
  } catch (err) {
    logger.error(`[notifyEligibleStudents] ${err.message}`);
  }
}

// Translate drive eligibility into a StudentProfile filter (mirror of eligibleDriveQuery
// but applied to profiles instead of drives).
function buildProfileFilterFromDrive(drive) {
  const e = drive.eligibility || {};
  const filter = {
    cgpa: { $gte: e.minCgpa || 0 },
    activeBacklogs: { $lte: e.maxBacklogs ?? 999 },
  };
  if (Array.isArray(e.allowedBranches) && e.allowedBranches.length) filter.branch = { $in: e.allowedBranches };
  if (Array.isArray(e.allowedBatches) && e.allowedBatches.length) filter.batch = { $in: e.allowedBatches };
  if (!e.allowPlaced) filter.placementStatus = { $ne: 'placed' };
  return filter;
}

export default { notify, notifyEligibleStudents };
