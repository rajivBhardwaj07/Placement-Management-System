// Analytics: aggregate placement statistics for the TPO dashboard and reports.
import StudentProfile from '../models/StudentProfile.js';
import Drive from '../models/Drive.js';
import Application from '../models/Application.js';
import Company from '../models/Company.js';

/** High-level placement statistics across the institute. */
export async function placementStats({ batch } = {}) {
  const studentMatch = {};
  if (batch) studentMatch.batch = parseInt(batch, 10);

  const [
    totalStudents,
    placedStudents,
    totalDrives,
    openDrives,
    totalCompanies,
    offersMade,
    branchAgg,
    packageAgg,
    placedList,
  ] = await Promise.all([
    StudentProfile.countDocuments(studentMatch),
    StudentProfile.countDocuments({ ...studentMatch, placementStatus: 'placed' }),
    Drive.countDocuments({}),
    Drive.countDocuments({ status: 'open' }),
    Company.countDocuments({}),
    Application.countDocuments({ status: 'selected' }),
    // Branch-wise placement.
    StudentProfile.aggregate([
      { $match: studentMatch },
      {
        $group: {
          _id: '$branch',
          total: { $sum: 1 },
          placed: { $sum: { $cond: [{ $eq: ['$placementStatus', 'placed'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    // Package stats from placed students.
    StudentProfile.aggregate([
      { $match: { ...studentMatch, placementStatus: 'placed', 'placedAt.ctc': { $gt: 0 } } },
      {
        $group: {
          _id: null,
          highest: { $max: '$placedAt.ctc' },
          average: { $avg: '$placedAt.ctc' },
          lowest: { $min: '$placedAt.ctc' },
          count: { $sum: 1 },
        },
      },
    ]),
    // CTC values for distribution buckets.
    StudentProfile.find({ ...studentMatch, placementStatus: 'placed', 'placedAt.ctc': { $gt: 0 } })
      .select('placedAt.ctc'),
  ]);

  const pkg = packageAgg[0] || { highest: 0, average: 0, lowest: 0, count: 0 };

  // Package distribution buckets (LPA).
  const buckets = [
    { label: '0–5', min: 0, max: 5, count: 0 },
    { label: '5–10', min: 5, max: 10, count: 0 },
    { label: '10–15', min: 10, max: 15, count: 0 },
    { label: '15–20', min: 15, max: 20, count: 0 },
    { label: '20+', min: 20, max: Infinity, count: 0 },
  ];
  placedList.forEach((s) => {
    const ctc = s.placedAt?.ctc || 0;
    const b = buckets.find((x) => ctc >= x.min && ctc < x.max);
    if (b) b.count += 1;
  });

  const branchWise = branchAgg.map((b) => ({
    branch: b._id || 'Unknown',
    total: b.total,
    placed: b.placed,
    percentage: b.total ? Math.round((b.placed / b.total) * 100) : 0,
  }));

  return {
    summary: {
      totalStudents,
      placedStudents,
      unplacedStudents: totalStudents - placedStudents,
      placementRate: totalStudents ? Math.round((placedStudents / totalStudents) * 100) : 0,
      totalDrives,
      openDrives,
      totalCompanies,
      offersMade,
    },
    package: {
      highest: +(pkg.highest || 0).toFixed(2),
      average: +(pkg.average || 0).toFixed(2),
      lowest: +(pkg.lowest || 0).toFixed(2),
      placedWithCtc: pkg.count,
    },
    branchWise,
    packageDistribution: buckets.map(({ label, count }) => ({ label, count })),
  };
}

/** Rows for CSV export of placed/unplaced students. */
export async function placementRows({ batch } = {}) {
  const match = {};
  if (batch) match.batch = parseInt(batch, 10);
  const profiles = await StudentProfile.find(match)
    .populate('user', 'name email')
    .populate('placedAt.company', 'name')
    .sort({ branch: 1 });

  return profiles.map((p) => ({
    name: p.user?.name || '',
    email: p.user?.email || '',
    rollNumber: p.rollNumber || '',
    branch: p.branch || '',
    batch: p.batch || '',
    cgpa: p.cgpa ?? '',
    backlogs: p.activeBacklogs ?? '',
    status: p.placementStatus,
    company: p.placedAt?.company?.name || '',
    ctc: p.placedAt?.ctc || '',
  }));
}

export default { placementStats, placementRows };
