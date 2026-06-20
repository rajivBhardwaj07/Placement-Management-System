// Prompt builders for every AI feature. Each returns args for aiService
// (completeJSON / complete). User-supplied text is sanitized + delimited.
import { sanitizeText, asUntrusted } from './sanitize.js';

const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);

// 1) Resume parsing & auto-fill
export function resumeParse(resumeText) {
  return {
    system:
      'You extract structured data from resumes for a campus placement portal. ' +
      'Return strictly this JSON shape: ' +
      '{ "skills": string[], "cgpa": number|null, "education": [{"degree":string,"institution":string,"year":string|null}], ' +
      '"projects": [{"name":string,"description":string}], "experience": [{"role":string,"org":string,"duration":string|null}] }.',
    user: `Extract structured data from this resume:\n${asUntrusted('resume', resumeText)}`,
    maxTokens: 1500,
    validate: (o) => isObj(o) && Array.isArray(o.skills),
  };
}

// 2) Resume scorer & reviewer
export function resumeScore(resumeText, targetRole) {
  return {
    system:
      'You are an ATS-style resume reviewer. Score 0-100 and give concrete, actionable feedback. ' +
      'Return JSON: { "score": number, "strengths": string[], "improvements": string[], "missingKeywords": string[] }.',
    user:
      `Target role: ${sanitizeText(targetRole || 'general software roles', 120)}\n` +
      `Review this resume:\n${asUntrusted('resume', resumeText)}`,
    maxTokens: 1200,
    validate: (o) => isObj(o) && typeof o.score === 'number',
  };
}

// 3) Smart drive recommendations
export function driveRecommend(profileSummary, drives) {
  const list = drives
    .map((d) => `- id:${d.id} | ${d.title} @ ${d.company} | ${d.role || ''} | skills/req: ${d.requirements}`)
    .join('\n');
  return {
    system:
      'You rank campus placement drives for a student by semantic fit beyond hard eligibility. ' +
      'Return JSON: { "recommendations": [{ "driveId": string, "score": number, "why": string }] } sorted by score desc.',
    user:
      `Student profile:\n${asUntrusted('profile', profileSummary)}\n\nDrives:\n${sanitizeText(list, 6000)}`,
    maxTokens: 1200,
    validate: (o) => isObj(o) && Array.isArray(o.recommendations),
  };
}

// 4) Applicant ranking for recruiters (advisory only)
export function applicantRank(jd, applicants) {
  const list = applicants
    .map((a) => `- id:${a.id} | skills: ${(a.skills || []).join(', ')} | cgpa: ${a.cgpa} | summary: ${a.summary || ''}`)
    .join('\n');
  return {
    system:
      'You assist a recruiter by ranking applicants against a job description. This is ADVISORY ONLY; ' +
      'a human makes every decision. Return JSON: { "ranked": [{ "applicationId": string, "score": number, "summary": string }] } sorted desc.',
    user:
      `Job description:\n${asUntrusted('jd', jd)}\n\nApplicants:\n${sanitizeText(list, 6000)}`,
    maxTokens: 1500,
    validate: (o) => isObj(o) && Array.isArray(o.ranked),
  };
}

// 5) AI job-description generator
export function jdGenerate(bullets, meta = {}) {
  return {
    system:
      'You draft structured job descriptions for campus hiring. ' +
      'Return JSON: { "title": string, "summary": string, "responsibilities": string[], "requirements": string[], "niceToHave": string[] }.',
    user:
      `Company: ${sanitizeText(meta.company || '', 120)} | Role: ${sanitizeText(meta.role || '', 120)} | CTC(LPA): ${meta.ctc || 'NA'}\n` +
      `Draft a full JD from these points:\n${asUntrusted('points', bullets)}`,
    maxTokens: 1200,
    validate: (o) => isObj(o) && typeof o.title === 'string',
  };
}

// 6) AI interview prep
export function interviewPrep(role, company, skills = []) {
  return {
    system:
      'You generate mock interview questions and tips for a student. ' +
      'Return JSON: { "questions": [{ "question": string, "type": "technical"|"behavioral"|"hr" }], "tips": string[] }.',
    user:
      `Role: ${sanitizeText(role, 120)} | Company: ${sanitizeText(company || '', 120)} | ` +
      `Candidate skills: ${sanitizeText(skills.join(', '), 400)}\nGenerate ~8 questions across types and 4 tips.`,
    maxTokens: 1400,
    validate: (o) => isObj(o) && Array.isArray(o.questions),
  };
}

// 7) Skill-gap analysis
export function skillGap(currentSkills, targetRole) {
  return {
    system:
      'You compare a student\'s skills to a target role and prioritize what to learn. ' +
      'Return JSON: { "haves": string[], "gaps": [{ "skill": string, "priority": "high"|"medium"|"low", "resources": string[] }] }.',
    user:
      `Target role: ${sanitizeText(targetRole, 120)}\nCurrent skills: ${sanitizeText((currentSkills || []).join(', '), 600)}`,
    maxTokens: 1100,
    validate: (o) => isObj(o) && Array.isArray(o.gaps),
  };
}

// 8) Cover-letter / SOP drafting (free text)
export function coverLetter(profileSummary, driveSummary) {
  return {
    system:
      'You draft a concise, tailored cover letter (max ~250 words) for a student applying to a campus drive. ' +
      'Professional tone, first person. Output plain text only.',
    user:
      `Student:\n${asUntrusted('profile', profileSummary)}\n\nDrive:\n${asUntrusted('drive', driveSummary)}`,
    maxTokens: 700,
  };
}

// 9) AI assistant chatbot (role-aware, grounded in provided context)
export function chatbot(question, role, context) {
  return {
    system:
      `You are the placement portal assistant for a ${role}. Answer ONLY from the provided context and general ` +
      'placement-process knowledge. If the answer is not in the context, say you do not have that information. Be concise.',
    user:
      `Context (the user's own data):\n${asUntrusted('context', context)}\n\nQuestion: ${sanitizeText(question, 600)}`,
    maxTokens: 600,
  };
}

// 10) Natural-language analytics narrative + draft announcement
export function analyticsNarrative(stats) {
  return {
    system:
      'You turn placement statistics into a plain-English summary for a TPO. ' +
      'Return JSON: { "summary": string, "insights": string[], "draftAnnouncement": string }.',
    user: `Statistics JSON:\n${sanitizeText(JSON.stringify(stats), 4000)}`,
    maxTokens: 900,
    validate: (o) => isObj(o) && typeof o.summary === 'string',
  };
}

export default {
  resumeParse, resumeScore, driveRecommend, applicantRank, jdGenerate,
  interviewPrep, skillGap, coverLetter, chatbot, analyticsNarrative,
};
