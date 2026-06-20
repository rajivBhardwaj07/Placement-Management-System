// Email service. Uses Nodemailer when SMTP is configured; otherwise logs to console (dev stub).
import nodemailer from 'nodemailer';
import env from '../config/env.js';
import logger from '../utils/logger.js';

let transporter = null;
if (env.mail.host && env.mail.user) {
  transporter = nodemailer.createTransport({
    host: env.mail.host,
    port: env.mail.port,
    secure: env.mail.port === 465,
    auth: { user: env.mail.user, pass: env.mail.pass },
  });
}

/**
 * Send an email. In dev without SMTP, this just logs — so flows never break.
 * @returns {Promise<{stubbed:boolean}>}
 */
export async function sendEmail({ to, subject, text, html }) {
  if (!transporter) {
    logger.info(`[email:stub] To: ${to} | Subject: ${subject}\n${text || html || ''}`);
    return { stubbed: true };
  }
  try {
    await transporter.sendMail({ from: env.mail.from, to, subject, text, html });
    logger.info(`[email] sent to ${to}: ${subject}`);
    return { stubbed: false };
  } catch (err) {
    // Never let email failure break the request flow.
    logger.error(`[email] failed to ${to}: ${err.message}`);
    return { stubbed: false, error: err.message };
  }
}

export default { sendEmail };
