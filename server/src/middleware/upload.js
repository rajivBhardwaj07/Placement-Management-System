// Multer config for file uploads (resumes, logos). Stores to local upload dir.
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import env from '../config/env.js';
import { uploadRoot } from '../services/storage.service.js';
import { ApiError } from '../utils/ApiError.js';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadRoot),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, unique);
  },
});

// Resume: PDF only. Logo: common image types.
const FILTERS = {
  resume: ['application/pdf'],
  image: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'],
};

function makeUploader(kind) {
  return multer({
    storage,
    limits: { fileSize: env.storage.maxUploadMb * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = FILTERS[kind] || [];
      if (allowed.includes(file.mimetype)) return cb(null, true);
      cb(ApiError.badRequest(`Invalid file type. Allowed: ${allowed.join(', ')}`));
    },
  });
}

export const uploadResume = makeUploader('resume').single('resume');
export const uploadLogo = makeUploader('image').single('logo');
