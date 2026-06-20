// OpenAI provider (optional). Implemented via fetch so no extra dependency is
// required unless AI_PROVIDER=openai is actually used. Mirrors the anthropic
// provider's `complete({ system, user, maxTokens })` → string contract.
import env from '../../../config/env.js';

export async function complete({ system, user, maxTokens = 1024 }) {
  if (!env.ai.openaiKey) throw new Error('OPENAI_API_KEY not configured');
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.ai.openaiKey}`,
    },
    body: JSON.stringify({
      model: env.ai.openaiModel,
      max_tokens: maxTokens,
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return (data.choices?.[0]?.message?.content || '').trim();
}

export default { complete };
