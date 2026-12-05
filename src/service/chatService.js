// In production builds VITE_API_URL must be set (see .env.example). The localhost
// fallback only applies to `npm run dev`, so a missing variable can never make a
// deployed site try to call the visitor's own machine.
const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000' : '');

let sessionId = null; // persists across calls without React state

export function resetSession() {
  sessionId = null;
}

// ── Silent wake-up ping ────────────────────────────────────────────────────
// Call this once on app mount (e.g. inside Chatbot's useEffect).
// Fires a GET /health request so Render starts spinning up the container
// while the recruiter is still reading the page — before they ever open chat.
export function pingServer() {
  if (!API_URL) return;
  fetch(`${API_URL}/health`, {
    method: 'GET',
    // No credentials / cookies needed — fire-and-forget
  }).catch(() => {
    // Intentionally swallow — we don't care if this fails.
    // Its only job is to wake the server, not return data.
  });
}

// ── Send a chat message ────────────────────────────────────────────────────
// Returns:
//   { ok: true, reply, sources, links }     success (sources/links may be empty arrays)
//   { ok: false, coldStart: true }          server not reachable yet: Render is waking up
//                                           (502/503/504, or the request failed outright)
//   { ok: false, coldStart: false, error }  anything else; `error` is already readable
//                                           (the backend's 429 messages are written for people)
const REQUEST_TIMEOUT_MS = 60_000;

export async function sendChatMessage(message) {
  if (!API_URL) {
    return { ok: false, coldStart: false, error: 'Chat is not configured.' };
  }

  let res;
  try {
    res = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, sessionId }),
      ...(typeof AbortSignal !== 'undefined' && AbortSignal.timeout
        ? { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }
        : {}),
    });
  } catch {
    // Network error / timeout. While Render is waking up the connection often fails instead of
    // returning a clean 503, so treat it as "still waking" and let the caller retry.
    return { ok: false, coldStart: true };
  }

  // Render's proxy answers 502/503/504 while the container boots
  if ([502, 503, 504].includes(res.status)) {
    return { ok: false, coldStart: true };
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON body (e.g. an HTML error page) */
  }

  if (!res.ok) {
    return {
      ok: false,
      coldStart: false,
      error: data?.error || 'Something went wrong. Please try again.',
    };
  }

  sessionId = data.sessionId; // persist for next turn
  return {
    ok: true,
    reply: data.reply,
    sources: Array.isArray(data.sources) ? data.sources : [],
    links: Array.isArray(data.links) ? data.links : [],
  };
}
