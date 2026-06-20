// Provider-agnostic AI wrapper. All AI features go through this module.
// - Chooses the provider from env (anthropic default, openai swappable)
// - Caches + throttles calls
// - completeJSON() coerces output into validated JSON (guardrail)
// - Never throws into the request flow when used via safeJSON(): callers degrade
//   gracefully to the non-AI path.
import env from '../../config/env.js';
import logger from '../../utils/logger.js';
import anthropic from './providers/anthropic.js';
import openai from './providers/openai.js';
import { cacheKey, getCached, setCached, withLimit } from './cache.js';
import { redactPII } from './sanitize.js';

function provider() {
  return env.ai.provider === 'openai' ? openai : anthropic;
}

export function isEnabled() {
  if (!env.ai.enabled) return false;
  return env.ai.provider === 'openai' ? !!env.ai.openaiKey : !!env.ai.anthropicKey;
}

class AIDisabledError extends Error {
  constructor() {
    super('AI features are disabled or not configured');
    this.code = 'AI_DISABLED';
  }
}
export { AIDisabledError };

/** Raw text completion (cached + throttled). */
export async function complete({ system, user, maxTokens = 1024, cacheTtl }) {
  if (!isEnabled()) throw new AIDisabledError();
  const key = cacheKey({ p: env.ai.provider, m: env.ai.model, system, user, maxTokens });
  const cached = getCached(key);
  if (cached !== null) return cached;

  logger.debug(`[ai] prompt: ${redactPII(user).slice(0, 200)}…`);
  const text = await withLimit(() => provider().complete({ system, user, maxTokens }));
  logger.debug(`[ai] response: ${redactPII(text).slice(0, 200)}…`);

  setCached(key, text, cacheTtl);
  return text;
}

// Extract the first JSON object/array from a model response (handles code fences,
// preambles). Returns parsed value or throws.
function parseJSON(text) {
  if (!text) throw new Error('Empty AI response');
  // Strip code fences.
  let t = text.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
  // Find the outermost JSON braces/brackets.
  const start = t.search(/[{[]/);
  if (start === -1) throw new Error('No JSON found in AI response');
  const open = t[start];
  const close = open === '{' ? '}' : ']';
  const end = t.lastIndexOf(close);
  if (end === -1) throw new Error('Malformed JSON in AI response');
  return JSON.parse(t.slice(start, end + 1));
}

/**
 * Completion that returns validated JSON.
 * @param {{system?:string, user:string, maxTokens?:number, validate?:(obj)=>boolean}} opts
 */
export async function completeJSON({ system, user, maxTokens = 1500, validate }) {
  const jsonSystem =
    (system ? system + '\n\n' : '') +
    'Respond with ONLY valid JSON. No prose, no markdown fences, no explanation outside the JSON.';
  const text = await complete({ system: jsonSystem, user, maxTokens });
  const obj = parseJSON(text);
  if (validate && !validate(obj)) throw new Error('AI JSON failed validation');
  return obj;
}

/** Convenience: run an AI JSON task, returning { ok, data } and never throwing. */
export async function safeJSON(opts) {
  try {
    const data = await completeJSON(opts);
    return { ok: true, data };
  } catch (err) {
    logger.warn(`[ai] degraded: ${err.message}`);
    return { ok: false, error: err.message };
  }
}

export default { isEnabled, complete, completeJSON, safeJSON, AIDisabledError };
