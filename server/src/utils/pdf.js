// PDF text extraction. Imports pdf-parse's lib entry directly to avoid the package's
// debug-mode file read that fires on the default ESM import.
import fs from 'fs';
import { createRequire } from 'module';
import logger from './logger.js';

const require = createRequire(import.meta.url);

export async function extractPdfText(absPath) {
  try {
    const pdfParse = require('pdf-parse/lib/pdf-parse.js');
    const buffer = fs.readFileSync(absPath);
    const data = await pdfParse(buffer);
    return (data.text || '').trim();
  } catch (err) {
    logger.error(`[pdf] extraction failed: ${err.message}`);
    return '';
  }
}

export default { extractPdfText };
