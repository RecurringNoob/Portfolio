// Words for each failure. The backend sends a machine-readable `code`; its `error` text is
// shown only where it was written for visitors (rate limits and the injection block).
/**
 * Turns an error response into the shape the UI works with.
 * @returns {{ ok: false, coldStart: false, error: string, code: string, retryAfter: number }}
 */
export function failure(status, body) {
  const code = body?.code ?? (status >= 500 ? 'server_error' : status === 400 ? 'validation' : 'error');
  const own = typeof body?.error === 'string' && body.error.trim() ? body.error : null;

  let error;
  if (code === 'server_error') error = 'The assistant ran into a problem. Please try again in a moment.';
  else if (code === 'validation') error = "That couldn't be sent. Try a shorter message.";
  else if (status === 429 || code === 'blocked') error = own ?? 'Please wait a moment and try again.';
  else error = 'Something went wrong. Please try again.';

  return { ok: false, coldStart: false, error, code, retryAfter: Number(body?.retryAfter) > 0 ? Number(body.retryAfter) : 0 };
}

