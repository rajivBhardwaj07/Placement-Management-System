// Eligibility engine: decides whether a student profile satisfies a drive's criteria.
// Authoritative — enforced server-side. The client only gets pre-filtered lists.

/**
 * @returns {{ eligible: boolean, reasons: string[] }}
 * reasons lists every failed criterion (empty when eligible).
 */
export function checkEligibility(profile, drive) {
  const reasons = [];
  const e = drive.eligibility || {};

  if (typeof e.minCgpa === 'number' && (profile.cgpa ?? 0) < e.minCgpa) {
    reasons.push(`CGPA ${profile.cgpa ?? 0} below required ${e.minCgpa}`);
  }
  if (typeof e.maxBacklogs === 'number' && (profile.activeBacklogs ?? 0) > e.maxBacklogs) {
    reasons.push(`Active backlogs ${profile.activeBacklogs ?? 0} exceed max ${e.maxBacklogs}`);
  }
  if (Array.isArray(e.allowedBranches) && e.allowedBranches.length &&
      !e.allowedBranches.includes(profile.branch)) {
    reasons.push(`Branch ${profile.branch || '—'} not in ${e.allowedBranches.join(', ')}`);
  }
  if (Array.isArray(e.allowedBatches) && e.allowedBatches.length &&
      !e.allowedBatches.includes(profile.batch)) {
    reasons.push(`Batch ${profile.batch || '—'} not eligible`);
  }
  if (!e.allowPlaced && profile.placementStatus === 'placed') {
    reasons.push('Already placed (this drive is not open to placed students)');
  }

  return { eligible: reasons.length === 0, reasons };
}

/**
 * Build a Mongo query fragment matching drives a student profile is eligible for.
 * Used to pre-filter the student-facing drive list at the DB level.
 */
export function eligibleDriveQuery(profile) {
  const q = {
    status: 'open',
    applicationDeadline: { $gt: new Date() },
    'eligibility.minCgpa': { $lte: profile.cgpa ?? 0 },
    'eligibility.maxBacklogs': { $gte: profile.activeBacklogs ?? 0 },
    $and: [
      { $or: [{ 'eligibility.allowedBranches': { $size: 0 } }, { 'eligibility.allowedBranches': profile.branch }] },
      { $or: [{ 'eligibility.allowedBatches': { $size: 0 } }, { 'eligibility.allowedBatches': profile.batch }] },
    ],
  };
  // Placed students only see drives that explicitly allow placed applicants.
  if (profile.placementStatus === 'placed') q['eligibility.allowPlaced'] = true;
  return q;
}

export default { checkEligibility, eligibleDriveQuery };
