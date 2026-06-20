// Storage abstraction. Currently 'local' (disk). Swap to S3/Cloudinary by adding a driver
// and switching on env.storage.driver — call sites stay unchanged.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import env from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_ROOT = path.join(__dirname, '..', '..', env.storage.uploadDir);

// Ensure the upload directory exists at startup.
fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

export const uploadRoot = UPLOAD_ROOT;

// Map a stored file (multer dest) to a public URL the client can fetch.
export function publicUrl(relativePath) {
  if (!relativePath) return null;
  if (env.storage.driver !== 'local') {
    // Future: return CDN/S3 URL.
  }
  const rel = relativePath.replace(/\\/g, '/').split('/').pop();
  return `/uploads/${rel}`;
}

// Resolve a stored public URL back to an absolute disk path (for pdf-parse, deletion).
export function absolutePathFromUrl(url) {
  if (!url) return null;
  const filename = url.split('/').pop();
  return path.join(UPLOAD_ROOT, filename);
}

export function removeFile(url) {
  try {
    const abs = absolutePathFromUrl(url);
    if (abs && fs.existsSync(abs)) fs.unlinkSync(abs);
  } catch {
    /* best-effort */
  }
}

export default { uploadRoot, publicUrl, absolutePathFromUrl, removeFile };
