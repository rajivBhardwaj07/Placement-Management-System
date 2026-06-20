// Company management. Admin: full CRUD. Company role: read/update own company only.
import Company from '../models/Company.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok, created, paginated } from '../utils/apiResponse.js';
import { publicUrl, removeFile } from '../services/storage.service.js';

// Resolve the company a recruiter user manages.
async function companyForUser(req) {
  if (req.user.role === 'admin') return null; // admin operates by :id
  const company = await Company.findOne({ managedBy: req.user._id });
  if (!company) throw ApiError.notFound('No company linked to this account');
  return company;
}

// Guard: a company user may only touch its own company.
async function loadCompanyForWrite(req) {
  const company = await Company.findById(req.params.id);
  if (!company) throw ApiError.notFound('Company not found');
  if (req.user.role === 'company' && String(company.managedBy) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only manage your own company');
  }
  return company;
}

/** GET /companies — list (admin sees all; public-ish for dropdowns). */
export const listCompanies = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '50', 10)));
  const filter = {};
  if (req.query.q) filter.name = new RegExp(req.query.q.trim(), 'i');
  if (req.query.sector) filter.sectors = req.query.sector;

  const [items, total] = await Promise.all([
    Company.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit),
    Company.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total }, 'Companies');
});

/** GET /companies/me — the recruiter's own company. */
export const getMyCompany = asyncHandler(async (req, res) => {
  const company = await companyForUser(req);
  return ok(res, company);
});

/** GET /companies/:id */
export const getCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw ApiError.notFound('Company not found');
  return ok(res, company);
});

/** POST /companies — admin creates a company (optionally with a recruiter login). */
export const createCompany = asyncHandler(async (req, res) => {
  const { name } = req.body;
  const company = await Company.create({
    name,
    description: req.body.description,
    website: req.body.website,
    sectors: req.body.sectors,
    hrName: req.body.hrName,
    hrEmail: req.body.hrEmail,
    hrPhone: req.body.hrPhone,
  });

  // Optionally provision a recruiter account.
  if (req.body.recruiterEmail && req.body.recruiterPassword) {
    const exists = await User.findOne({ email: req.body.recruiterEmail.toLowerCase() });
    if (exists) throw ApiError.conflict('Recruiter email already in use');
    const recruiter = new User({
      name: req.body.hrName || `${name} Recruiter`,
      email: req.body.recruiterEmail,
      role: 'company',
      password: req.body.recruiterPassword,
      company: company._id,
    });
    await recruiter.save();
    company.managedBy = recruiter._id;
    await company.save();
  }

  return created(res, company, 'Company created');
});

/** PUT /companies/:id — admin or owning recruiter. */
export const updateCompany = asyncHandler(async (req, res) => {
  const company = await loadCompanyForWrite(req);
  const fields = ['name', 'description', 'website', 'sectors', 'hrName', 'hrEmail', 'hrPhone'];
  for (const f of fields) if (req.body[f] !== undefined) company[f] = req.body[f];
  await company.save();
  return ok(res, company, 'Company updated');
});

/** POST /companies/:id/logo */
export const uploadLogo = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No logo file uploaded');
  const company = await loadCompanyForWrite(req);
  if (company.logoUrl) removeFile(company.logoUrl);
  company.logoUrl = publicUrl(req.file.path);
  await company.save();
  return ok(res, { logoUrl: company.logoUrl }, 'Logo updated');
});

/** DELETE /companies/:id — admin only (soft delete). */
export const deactivateCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw ApiError.notFound('Company not found');
  company.isActive = false;
  await company.save();
  return ok(res, null, 'Company deactivated');
});
