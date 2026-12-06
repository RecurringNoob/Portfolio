import { useCallback, useEffect, useRef, useState } from 'react';
import { sendChatMessage, sendFeedback, analyzeJob, resetSession } from '../service/chatService.js';

// Message shapes (all have an `id`):
//   { role: 'user', text }
//   { role: 'bot',  text, sources?, links?, feedbackId?, canRate?, rating?, ratingFailed?, suggestion?, offerFollowUps? }
//   { role: 'bot',  kind: 'jobmatch', result, roleName }
//   { role: 'bot',  isError: true, text, retryText?, links? }
//   { role: 'bot',  isStatus: true, text }          transient: never saved

const TRANSCRIPT_KEY = 'portfolio-chat-transcript';
const MAX_SAVED = 60;

// Render's free tier can take ~50s to wake: 16 tries x 5s = 80s covers it.
const RETRY_INTERVAL_MS = 5000;
const MAX_RETRIES = 16;
const SLOW_AFTER_MS = 8000;

const GREETING = {
  id: 'greeting',
  role: 'bot',
  text: "Hi! I'm the portfolio assistant. Ask me about projects, skills, experience, or how to get in touch.",
};

const WAKING_TEXT =
  "⏳ Waking up the AI… this usually takes about 20 seconds. I'll send your message automatically once it's ready!";
const GAVE_UP_TEXT =
  "I couldn't reach the assistant. It may be down for a moment. Please try again shortly, or use the contact section of the portfolio.";
const CONTACT_LINK = { label: 'Contact section', path: '/#contact' };

// Errors where sending the same text again can't help.
const NO_RETRY = new Set(['blocked', 'validation', 'daily_limit', 'rate_limited', 'config']);

const newId = () => (globalThis.crypto?.randomUUID?.() ?? `m-${Date.now()}-${Math.random().toString(36).slice(2)}`);

// ── Transcript persistence (per tab, survives a refresh) ───────────────────

function loadTranscript() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(TRANSCRIPT_KEY) ?? 'null');
    if (!Array.isArray(saved) || saved.length === 0) return null;
    // A trailing question with no answer means the page was closed mid-request: drop it.
    while (saved.length > 0 && saved.at(-1)?.role === 'user') saved.pop();
    return saved.length > 0 ? saved : null;
  } catch {
    return null;
  }
}

function saveTranscript(messages) {
  try {
    const keep = messages.filter((m) => !m.isStatus).slice(-MAX_SAVED);
    sessionStorage.setItem(TRANSCRIPT_KEY, JSON.stringify(keep));
  } catch { /* storage full or disabled: the chat still works, it just won't survive a refresh */ }
}

function clearTranscript() {
  try { sessionStorage.removeItem(TRANSCRIPT_KEY); } catch { /* ignore */ }
}

// ── Waiting for a sleeping server ──────────────────────────────────────────

const sleep = (ms, signal) => new Promise((resolve) => {
  const timer = setTimeout(done, ms);
  function done() { clearTimeout(timer); signal?.removeEventListener('abort', done); resolve(); }
  signal?.addEventListener('abort', done);
});

/**
 * Runs `attempt` until the server answers. A request that fails because the server is still
 * starting is retried one at a time, so a late wake-up can never produce duplicate replies.
 * @returns the attempt's result, `{ aborted: true }`, or `{ gaveUp: true }`
 */
async function untilAwake(attempt, { signal, onWaking }) {
  for (let tries = 0; ; tries++) {
    const result = await attempt();
    if (!result.coldStart) return result;
    if (signal.aborted) return { ok: false, aborted: true };
    if (tries === 0) onWaking();
    if (tries >= MAX_RETRIES) return { ok: false, gaveUp: true };
    await sleep(RETRY_INTERVAL_MS, signal);
    if (signal.aborted) return { ok: false, aborted: true };
  }
}

// ── The hook ───────────────────────────────────────────────────────────────

export function useChat() {
  const [messages, setMessages] = useState(() => loadTranscript() ?? [GREETING]);
  const [phase, setPhase] = useState('idle');      // 'idle' | 'sending' | 'warming'
  const [stage, setStage] = useState(null);        // 'reading' | 'writing' | 'checking' | 'revising' | null
  const [slow, setSlow] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0); // rate-limit cooldown

  const abortRef = useRef(null);
  const generationRef = useRef(0);    // bumped when the chat is reset/unmounted: stale results are dropped
  const busyRef = useRef(false);
  const cooldownUntilRef = useRef(0);

  useEffect(() => { saveTranscript(messages); }, [messages]);

  // Cancel anything in flight when the chat unmounts.
  useEffect(() => () => {
    generationRef.current += 1;
    abortRef.current?.abort();
  }, []);

  // "Still working…" hint if no progress arrives for a while.
  useEffect(() => {
    if (phase !== 'sending') return undefined;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => { clearTimeout(timer); setSlow(false); };
  }, [phase]);

  // Cooldown countdown, ticking once a second while it is active.
  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(
      () => setSecondsLeft(Math.max(0, Math.ceil((cooldownUntilRef.current - Date.now()) / 1000))),
      1000,
    );
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const append = useCallback((message) => {
    setMessages((prev) => [...prev, { id: newId(), ...message }]);
  }, []);

  const startCooldown = useCallback((seconds) => {
    cooldownUntilRef.current = Date.now() + seconds * 1000;
    setSecondsLeft(Math.ceil(seconds));
  }, []);

  /** Shared by chat messages and job matching: one request at a time, with wake-up retries. */
  const run = useCallback(async (attempt, { onOk, retryText }) => {
    if (busyRef.current || Date.now() < cooldownUntilRef.current) return;
    busyRef.current = true;
    const generation = ++generationRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    const current = () => generationRef.current === generation;

    setPhase('sending');
    setStage(null);

    let wakingId = null;
    const result = await untilAwake(() => attempt({ signal: controller.signal, onStage: (s) => current() && setStage(s) }), {
      signal: controller.signal,
      onWaking: () => {
        if (!current()) return;
        wakingId = newId();
        setPhase('warming');
        setMessages((prev) => [...prev, { id: wakingId, role: 'bot', isStatus: true, text: WAKING_TEXT }]);
      },
    });

    if (!current()) return; // the chat was reset or closed while waiting; newChat() already cleaned up

    busyRef.current = false;
    setPhase('idle');
    setStage(null);
    if (wakingId) setMessages((prev) => prev.filter((m) => m.id !== wakingId));
    if (result.aborted) return;

    if (result.ok) { onOk(result); return; }

    if (result.gaveUp) {
      append({ role: 'bot', isError: true, text: GAVE_UP_TEXT, retryText, links: [CONTACT_LINK] });
      return;
    }

    if (result.retryAfter > 0) startCooldown(result.retryAfter);
    append({
      role: 'bot',
      isError: true,
      text: result.error,
      retryText: NO_RETRY.has(result.code) ? undefined : retryText,
      links: result.code === 'daily_limit' ? [CONTACT_LINK] : undefined,
    });
  }, [append, startCooldown]);

  /** Send a question. `resend` re-asks a question already on screen (after an error). */
  const send = useCallback((text, { resend = false } = {}) => {
    const message = String(text ?? '').trim();
    if (!message || busyRef.current || Date.now() < cooldownUntilRef.current) return;

    if (!resend) append({ role: 'user', text: message });

    return run(
      ({ signal, onStage }) => sendChatMessage(message, { signal, onStage }),
      {
        retryText: message,
        onOk: (r) => {
          setMessages((prev) => {
            const hadConversation = prev.some((m) => m.role === 'user');
            const next = [...prev];
            if (r.sessionRestarted && hadConversation) {
              next.push({
                id: newId(), role: 'bot', isStatus: true,
                text: 'The assistant restarted, so it no longer remembers your earlier messages.',
              });
            }
            next.push({
              id: newId(), role: 'bot', text: r.reply, sources: r.sources, links: r.links,
              feedbackId: r.feedbackId, canRate: r.canRate && Boolean(r.feedbackId), suggestion: r.suggestion,
              offerFollowUps: r.unverified,
            });
            return next;
          });
        },
      },
    );
  }, [append, run]);

  /** Re-ask after an error: removes the error message and sends the same question again. */
  const retry = useCallback((errorId, text) => {
    if (busyRef.current) return;
    setMessages((prev) => prev.filter((m) => m.id !== errorId));
    send(text, { resend: true });
  }, [send]);

  /** Compare a job description with the profile. */
  const matchJob = useCallback(({ jobDescription, role }) => {
    const roleName = String(role ?? '').trim();
    const description = String(jobDescription ?? '').trim();
    if (description.length < 50 || busyRef.current || Date.now() < cooldownUntilRef.current) return;

    append({ role: 'user', text: roleName ? `Match a job: ${roleName}` : 'Match a job description' });

    return run(
      ({ signal }) => analyzeJob({ jobDescription: description, role: roleName || undefined }, { signal }),
      { onOk: (r) => append({ role: 'bot', kind: 'jobmatch', result: r.result, roleName }) },
    );
  }, [append, run]);

  /** Thumbs up / down on a reply. Shown immediately, undone if the server can't be reached. */
  const rate = useCallback(async (id, value) => {
    const target = messages.find((m) => m.id === id);
    if (!target?.feedbackId || target.rating === value) return;

    const patch = (fields) => setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...fields } : m)));
    const before = target.rating ?? null;

    patch({ rating: value, ratingFailed: false });
    const saved = await sendFeedback(target.feedbackId, value);
    if (!saved) patch({ rating: before, ratingFailed: true });
  }, [messages]);

  /** Start over: forget the conversation here and on the next request. */
  const newChat = useCallback(() => {
    generationRef.current += 1;
    abortRef.current?.abort();
    busyRef.current = false;
    resetSession();
    clearTranscript();
    setMessages([GREETING]);
    setPhase('idle');
    setStage(null);
  }, []);

  return { messages, phase, stage, slow, secondsLeft, send, retry, matchJob, rate, newChat };
}
