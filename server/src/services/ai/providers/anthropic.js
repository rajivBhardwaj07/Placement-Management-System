// Anthropic Claude provider. Uses the official @anthropic-ai/sdk.
// Default model is Haiku 4.5 (claude-haiku-4-5-20251001) — note Haiku does NOT
// support the `effort` or `thinking` parameters, so we don't send them.
import Anthropic from '@anthropic-ai/sdk';
import env from '../../../config/env.js';

let client = null;
function getClient() {
  if (!client) {
    if (!env.ai.anthropicKey) throw new Error('ANTHROPIC_API_KEY not configured');
    client = new Anthropic({ apiKey: env.ai.anthropicKey });
  }
  return client;
}

/**
 * Low-level completion.
 * @param {{system?:string, user:string, maxTokens?:number}} opts
 * @returns {Promise<string>} the model's text output
 */
export async function complete({ system, user, maxTokens = 1024 }) {
  const res = await getClient().messages.create({
    model: env.ai.model,
    max_tokens: maxTokens,
    ...(system ? { system } : {}),
    messages: [{ role: 'user', content: user }],
  });
  // Concatenate text blocks.
  return (res.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();
}

export default { complete };
