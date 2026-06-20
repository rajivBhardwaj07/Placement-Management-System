// Guardrails for user-controlled text entering prompts.
// Defends against prompt injection by neutralizing common override phrases and
// clearly delimiting untrusted content. Not a silver bullet — paired with the
// rule that every AI output is advisory and human-reviewed.

const INJECTION_PATTERNS = [
  /ignore (all|any|the) (previous|prior|above) (instructions|prompts?)/gi,
  /disregard (all|any|the)? ?(previous|prior|above)/gi,
  /you are now/gi,
  /system prompt/gi,
  /\bact as\b/gi,
];

export function sanitizeText(input, maxLen = 12000) {
  if (!input) return '';
  let text = String(input).slice(0, maxLen);
  for (const re of INJECTION_PATTERNS) text = text.replace(re, '[redacted]');
  return text.trim();
}

// Wrap untrusted content in explicit delimiters so the model treats it as data.
export function asUntrusted(label, content) {
  return `<${label}>\n${sanitizeText(content)}\n</${label}>`;
}

// Redact obvious PII for logging (emails, phone numbers).
export function redactPII(text) {
  if (!text) return text;
  return String(text)
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/\b\d{10}\b/g, '[phone]');
}

export default { sanitizeText, asUntrusted, redactPII };
