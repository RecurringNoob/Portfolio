import { createSSEParser } from '../chat/sse.js';
import { failure } from '../chat/errors.js';

// In production builds VITE_API_URL must be set (see .env.example). The localhost
// fallback only applies to `npm run dev`, so a missing variable can never make a
// deployed site try to call the visitor's own machine.
const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000' : '');

const REQUEST_TIMEOUT_MS = 60_000;
const SESSION_KEY = 'portfolio-chat-session';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ── Conversation id ────────────────────────────────────────────────────────
// Kept in sessionStorage so a page refresh continues the same conversation on the server
// (the transcript is restored from there too, see chat/useChat.js). It is per tab and gone
// when the tab closes. If storage is unavailable it simply lives in memory.
function readSession() {
  try {
    const v = sessionStorage.getItem(SESSION_KEY);
    return v && UUID.test(v) ? v : null;
  } catch {
    return null;
  }
}

let sessionId = readSession();

function rememberSession(id) {
  sessionId = id;
  try {
    if (id) sessionStorage.setItem(SESSION_KEY, id);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch { /* private mode / storage disabled: keep it in memory only */ }
}

export function resetSession() {
  rememberSession(null);
}

// ── Silent wake-up ping ────────────────────────────────────────────────────
// Fires a GET /health request so Render starts spinning up the container while the
// recruiter is still reading the page, before they ever open the chat.
export function pingServer() {
  if (!API_URL) return;
  fetch(`${API_URL}/health`, { method: 'GET' }).catch(() => {
    // Intentionally swallowed: its only job is to wake the server, not return data.
  });
}

// ── Site config (name, headline) ───────────────────────────────────────────
let configPromise = null;

/** @returns {Promise<{ name?: string, headline?: string } | null>} null when unavailable */
export function fetchConfig() {
  if (!API_URL) return Promise.resolve(null);
  configPromise ??= fetch(`${API_URL}/config`)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .then((c) => {
      if (!c) configPromise = null; // let a later open try again
      return c;
    });
  return configPromise;
}

// ── Shared request plumbing ────────────────────────────────────────────────

/** An AbortSignal that fires on the caller's signal OR after `ms`. Call done() when finished. */
function linkedAbort(external, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  const onAbort = () => controller.abort();
  if (external?.aborted) controller.abort();
  external?.addEventListener('abort', onAbort);
  return {
    signal: controller.signal,
    done() {
      clearTimeout(timer);
      external?.removeEventListener('abort', onAbort);
    },
  };
}

/** The result for "the request never completed": caller cancelled, or the server is waking up. */
const unreachable = (signal) => (signal?.aborted ? { ok: false, aborted: true } : { ok: false, coldStart: true });

const isWaking = (status) => status === 502 || status === 503 || status === 504;

function chatSuccess(data) {
  if (typeof data?.sessionId === 'string' && UUID.test(data.sessionId)) rememberSession(data.sessionId);
  return {
    ok: true,
    reply: String(data?.reply ?? ''),
    sources: Array.isArray(data?.sources) ? data.sources : [],
    links: Array.isArray(data?.links) ? data.links : [],
    feedbackId: typeof data?.feedbackId === 'string' ? data.feedbackId : null,
    // Fixed replies (greeting, resume, contact...) don't need a rating; model answers do.
    canRate: data?.answeredBy === 'model',
    suggestion: data?.suggestion ?? null,
    // The answer could not be verified against the profile, so the server replied with a safe fallback.
    unverified: data?.guardrailViolation === true,
    sessionRestarted: data?.sessionRestarted === true,
  };
}

// ── Send a chat message ────────────────────────────────────────────────────
// Asks for a Server-Sent Events response so the UI can show real progress ("Writing an
// answer…", "Checking it against the profile…"); the server falls back to a single JSON body
// for clients that don't ask. Returns:
//   { ok: true, reply, sources, links, feedbackId, canRate, suggestion, unverified, sessionRestarted }
//   { ok: false, coldStart: true }        server unreachable / waking up (Render): retry later
//   { ok: false, aborted: true }          the caller cancelled
//   { ok: false, error, code, retryAfter } anything else; `error` is already readable
export async function sendChatMessage(message, { onStage, signal } = {}) {
  if (!API_URL) return { ok: false, coldStart: false, error: 'Chat is not configured.', code: 'config', retryAfter: 0 };

  const link = linkedAbort(signal, REQUEST_TIMEOUT_MS);
  try {
    let res;
    try {
      res = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream, application/json;q=0.9' },
        body: JSON.stringify({ message, sessionId }),
        signal: link.signal,
      });
    } catch {
      // Network error / timeout. While Render is waking up the connection often fails instead of
      // returning a clean 503, so treat it as "still waking" and let the caller retry.
      return unreachable(signal);
    }

    if (isWaking(res.status)) return { ok: false, coldStart: true };

    if (res.ok && res.body && (res.headers.get('content-type') ?? '').includes('text/event-stream')) {
      return await readStream(res, { onStage, signal });
    }

    const data = await res.json().catch(() => null); // may be an HTML error page
    return res.ok && data ? chatSuccess(data) : failure(res.status, data);
  } finally {
    link.done();
  }
}

async function readStream(res, { onStage, signal }) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let outcome = null;

  const parser = createSSEParser(({ event, data }) => {
    if (event === 'stage' && typeof data?.stage === 'string') onStage?.(data.stage);
    else if (event === 'result' && data) outcome = chatSuccess(data);
    else if (event === 'error') outcome = failure(Number(data?.status) || 500, data);
  });

  try {
    while (!outcome) {
      const { done, value } = await reader.read();
      if (done) break;
      parser.push(decoder.decode(value, { stream: true }));
    }
  } catch {
    return unreachable(signal);
  } finally {
    reader.cancel().catch(() => {});
  }

  // The stream ended with no result: the connection dropped (e.g. the server restarted).
  return outcome ?? unreachable(signal);
}

// ── Rate a reply ───────────────────────────────────────────────────────────
/** @param {'thumbs_up'|'thumbs_down'} signal  @returns {Promise<boolean>} whether it was saved */
export async function sendFeedback(feedbackId, signal) {
  if (!API_URL || !feedbackId) return false;
  try {
    const res = await fetch(`${API_URL}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedbackId, signal, ...(sessionId ? { sessionId } : {}) }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ── Match a job description against the profile ────────────────────────────
// Returns { ok: true, result } (result: atsScore, matchedKeywords, missingKeywords,
// recommendation) or the same failure shapes as sendChatMessage.
export async function analyzeJob({ jobDescription, role }, { signal } = {}) {
  if (!API_URL) return { ok: false, coldStart: false, error: 'Chat is not configured.', code: 'config', retryAfter: 0 };

  const link = linkedAbort(signal, REQUEST_TIMEOUT_MS);
  try {
    let res;
    try {
      res = await fetch(`${API_URL}/job-match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription, ...(role ? { role } : {}) }),
        signal: link.signal,
      });
    } catch {
      return unreachable(signal);
    }

    if (isWaking(res.status)) return { ok: false, coldStart: true };

    const data = await res.json().catch(() => null);
    if (!res.ok || !data) return failure(res.status, data);
    return { ok: true, result: data };
  } finally {
    link.done();
  }
}
