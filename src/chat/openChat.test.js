import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openChat, onOpenChat } from './openChat.js';
import { startersFor } from './starters.js';
import { themeFor, CHAT_THEMES } from './theme.js';

test('openChat reaches every listener with its detail', () => {
  const got = [];
  const stop = onOpenChat((detail) => got.push(detail));
  openChat({ draft: 'hello' });
  openChat();
  assert.deepEqual(got, [{ draft: 'hello' }, {}]);
  stop();
});

test('after unsubscribing, openChat no longer reaches the listener', () => {
  let calls = 0;
  const stop = onOpenChat(() => { calls += 1; });
  stop();
  openChat();
  assert.equal(calls, 0);
});

test('starters: the CV set is recruiter-oriented and uses the name', () => {
  const chips = startersFor('cv', 'Tanmay');
  assert.deepEqual(chips.map((c) => c.label), ['Best projects', 'Backend', 'Resume', 'Contact']);
  for (const chip of chips) assert.match(chip.message, /Tanmay/);
});

test('theme: the CV theme sits above the page overlays and picks its own starters', () => {
  assert.equal(CHAT_THEMES.cv.starters, 'cv');
  assert.equal(CHAT_THEMES.netflix.starters, null);
  assert.equal(themeFor('nope'), CHAT_THEMES.netflix);
  assert.match(CHAT_THEMES.cv.launcherLayer, /1100/);
});
