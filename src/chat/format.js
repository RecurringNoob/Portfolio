/** Seconds -> short human wait: 23 -> "23 seconds", 150 -> "3 minutes", 7300 -> "3 hours". */
export function formatWait(seconds) {
  const s = Math.max(1, Math.ceil(seconds));
  if (s < 60) return `${s} second${s === 1 ? '' : 's'}`;
  if (s < 3600) { const m = Math.ceil(s / 60); return `${m} minute${m === 1 ? '' : 's'}`; }
  const h = Math.ceil(s / 3600);
  return `${h} hour${h === 1 ? '' : 's'}`;
}

/** "Tanmay Khandelwal" -> "Tanmay"; falls back when there is no usable name. */
export function firstNameOf(name, fallback = 'Tanmay') {
  const first = String(name ?? '').trim().split(/\s+/)[0];
  return first || fallback;
}
