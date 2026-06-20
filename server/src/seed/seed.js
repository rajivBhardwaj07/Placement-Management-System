// Seed script: wipes core collections and inserts a demo dataset.
// Run with: npm run seed
import mongoose from 'mongoose';
import env from '../config/env.js';
import connectDB from '../config/db.js';
import logger from '../utils/logger.js';

import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Company from '../models/Company.js';
import Drive from '../models/Drive.js';
import Application from '../models/Application.js';
import Announcement from '../models/Announcement.js';
import Notification from '../models/Notification.js';

const BRANCHES = ['CSE', 'ECE', 'ME', 'IT'];

async function createUser({ name, email, role, password }) {
  const u = new User({ name, email, role, password });
  await u.save();
  return u;
}

async function run() {
  await connectDB();
  logger.info('Seeding database…');

  // Clear existing data.
  await Promise.all([
    User.deleteMany({}),
    StudentProfile.deleteMany({}),
    Company.deleteMany({}),
    Drive.deleteMany({}),
    Application.deleteMany({}),
    Announcement.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  // ── Admin / TPO ──
  const admin = await createUser({
    name: 'TPO Admin', email: 'admin@placement.local', role: 'admin', password: 'Admin@123',
  });

  // ── Companies (+ recruiter logins) ──
  const companySeeds = [
    { name: 'Acme Corp', sectors: ['IT', 'Cloud'], hr: 'hr@acme.com' },
    { name: 'Globex', sectors: ['Fintech'], hr: 'hr@globex.com' },
    { name: 'Initech', sectors: ['Software'], hr: 'hr@initech.com' },
  ];
  const companies = [];
  for (const c of companySeeds) {
    const recruiter = await createUser({
      name: `${c.name} Recruiter`, email: c.hr, role: 'company', password: 'Company@123',
    });
    const company = await Company.create({
      name: c.name,
      description: `${c.name} is a leading firm in ${c.sectors.join(', ')}.`,
      sectors: c.sectors,
      hrName: `${c.name} Recruiter`,
      hrEmail: c.hr,
      managedBy: recruiter._id,
    });
    recruiter.company = company._id;
    await recruiter.save();
    companies.push(company);
  }

  // ── Students (+ profiles) ──
  const students = [];
  for (let i = 1; i <= 12; i++) {
    const branch = BRANCHES[i % BRANCHES.length];
    const user = await createUser({
      name: `Student ${i}`,
      email: `student${i}@college.edu`,
      role: 'student',
      password: 'Student@123',
    });
    const profile = await StudentProfile.create({
      user: user._id,
      rollNumber: `21${branch}${String(i).padStart(3, '0')}`,
      phone: `90000000${String(i).padStart(2, '0')}`,
      branch,
      batch: 2026,
      cgpa: +(6 + (i % 4) + Math.random()).toFixed(2),
      activeBacklogs: i % 5 === 0 ? 1 : 0,
      skills: ['JavaScript', 'React', 'Node.js', 'Python', 'SQL'].slice(0, (i % 4) + 2),
      links: { github: `https://github.com/student${i}` },
      placementStatus: 'unplaced',
    });
    user.studentProfile = profile._id;
    await user.save();
    students.push({ user, profile });
  }

  // ── Drives ──
  const now = Date.now();
  const drives = await Drive.insertMany([
    {
      company: companies[0]._id, title: 'SDE-1', role: 'Software Engineer',
      description: 'Build scalable backend services. Strong DS/Algo + Node.js.',
      location: 'Bengaluru', jobType: 'full_time', ctc: 18,
      eligibility: { minCgpa: 7.5, maxBacklogs: 0, allowedBranches: ['CSE', 'IT'], allowedBatches: [2026] },
      rounds: [
        { name: 'Online Test', order: 1, mode: 'online' },
        { name: 'Technical Interview', order: 2, mode: 'online' },
        { name: 'HR Interview', order: 3, mode: 'online' },
      ],
      applicationDeadline: new Date(now + 14 * 864e5), status: 'open', createdBy: admin._id,
    },
    {
      company: companies[1]._id, title: 'Data Analyst', role: 'Analyst',
      description: 'SQL, Python, dashboards. Fintech domain exposure a plus.',
      location: 'Remote', jobType: 'full_time', ctc: 12,
      eligibility: { minCgpa: 6.5, maxBacklogs: 1, allowedBranches: [], allowedBatches: [2026] },
      rounds: [
        { name: 'Aptitude', order: 1, mode: 'online' },
        { name: 'Case Study', order: 2, mode: 'offline' },
      ],
      applicationDeadline: new Date(now + 7 * 864e5), status: 'open', createdBy: admin._id,
    },
    {
      company: companies[2]._id, title: 'Backend Intern', role: 'Intern',
      description: 'Summer internship. Node.js + databases. PPO possible.',
      location: 'Hyderabad', jobType: 'internship_ppo', ctc: 0, stipend: 40,
      eligibility: { minCgpa: 7.0, maxBacklogs: 0, allowedBranches: ['CSE', 'IT', 'ECE'], allowedBatches: [2026] },
      rounds: [{ name: 'Screening', order: 1, mode: 'online' }],
      applicationDeadline: new Date(now + 10 * 864e5), status: 'open', createdBy: admin._id,
    },
  ]);

  // ── A few applications ──
  for (let i = 0; i < 5; i++) {
    const s = students[i];
    const d = drives[i % drives.length];
    await Application.create({
      student: s.profile._id, drive: d._id, company: d.company,
      status: 'applied',
      statusHistory: [{ status: 'applied', at: new Date(), by: s.user._id }],
    });
  }

  // ── Announcement ──
  await Announcement.create({
    title: 'Welcome to the Placement Season 2026!',
    body: 'Keep your profiles updated. Drives are now live — check eligibility and apply before deadlines.',
    pinned: true,
    createdBy: admin._id,
  });

  logger.info('✔ Seed complete');
  logger.info('Logins:');
  logger.info('  Admin    → admin@placement.local / Admin@123');
  logger.info('  Company  → hr@acme.com / Company@123');
  logger.info('  Student  → student1@college.edu / Student@123');

  await mongoose.connection.close();
  process.exit(0);
}

run().catch(async (err) => {
  logger.error('Seed failed:', err);
  await mongoose.connection.close();
  process.exit(1);
});
