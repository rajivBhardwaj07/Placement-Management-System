# services/ai/ — Context

Provider-agnostic AI layer. ALL AI calls route through here. Keys stay server-side.

## Files
- `aiService.js` — the wrapper. `isEnabled()`, `complete({system,user,maxTokens})` (raw text,
  cached+throttled), `completeJSON({...,validate})` (forces+parses+validates JSON),
  `safeJSON()` (never throws — returns `{ok,data}` for graceful degradation).
- `providers/anthropic.js` — default. @anthropic-ai/sdk `messages.create`. Model from
  env.ai.model (claude-haiku-4-5-20251001). NOTE: Haiku has no `effort`/`thinking` params.
- `providers/openai.js` — optional, fetch-based (no dep). Used when AI_PROVIDER=openai.
- `prompts.js` — one builder per feature; returns aiService args. Sanitizes + delimits
  untrusted user text.
- `sanitize.js` — `sanitizeText` (strips injection phrases), `asUntrusted` (delimits),
  `redactPII` (for logs).
- `cache.js` — in-memory TTL cache (`cacheKey/getCached/setCached`) + `withLimit`
  concurrency gate (max 3). Swap for Redis for multi-instance.

## The 10 features (controllers/ai.controller.js → routes/ai.routes.js)
1 resume parse  2 resume score  3 drive recommend  4 applicant rank (advisory)
5 JD generate   6 interview prep 7 skill-gap        8 cover letter (text)
9 chatbot (role-aware, grounded) 10 analytics narrative

## Guardrails (required, enforced here)
- Every output is advisory; humans confirm (e.g. ranking never changes status).
- All JSON validated before use (`validate` fns); failures degrade via safeJSON.
- User text sanitized + wrapped in <untrusted> delimiters against prompt injection.
- Prompts/responses logged at debug with PII redacted.
- AI disabled or key missing → endpoints return 503; client hides AI UI via /ai/status.
- Expensive results cached on docs: StudentProfile.parsedResume/resumeScore,
  Application.aiMatchScore/aiSummary.
