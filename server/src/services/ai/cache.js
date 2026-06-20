// Lightweight in-memory TTL cache + a simple concurrency limiter for AI calls.
// Keeps cost/latency down and protects the provider from bursts. For multi-instance
// deployments, swap for Redis behind the same interface.
import crypto from 'crypto';

const store = new Map(); // key -> { value, expires }
const DEFAULT_TTL_MS = 10 * 60 * 1000;

export function cacheKey(parts) {
  return crypto.createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

export function getCached(key) {
  const hit = store.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expires) {
    store.delete(key);
    return null;
  }
  return hit.value;
}

export function setCached(key, value, ttl = DEFAULT_TTL_MS) {
  store.set(key, { value, expires: Date.now() + ttl });
}

// Minimal concurrency gate.
let active = 0;
const queue = [];
const MAX_CONCURRENT = 3;

export function withLimit(fn) {
  return new Promise((resolve, reject) => {
    const run = () => {
      active += 1;
      Promise.resolve(fn())
        .then(resolve, reject)
        .finally(() => {
          active -= 1;
          const next = queue.shift();
          if (next) next();
        });
    };
    if (active < MAX_CONCURRENT) run();
    else queue.push(run);
  });
}

export default { cacheKey, getCached, setCached, withLimit };
