import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSSEParser } from './sse.js';
import { parseBlocks, parseInline } from './markdown.js';
import { formatWait, firstNameOf } from './format.js';
import { startersFor } from './starters.js';

const collect = (chunks) => {
  const got = [];
  const p = createSSEParser((e) => got.push(e));
  chunks.forEach((c) => p.push(c));
  return got;
};

test('sse: parses events, ignores comments and keep-alives', () => {
  const got = collect([': hi\n\nevent: stage\ndata: {"stage":"writing"}\n\nevent: result\ndata: {"reply":"ok"}\n\n']);
  assert.deepEqual(got, [
    { event: 'stage', data: { stage: 'writing' } },
    { event: 'result', data: { reply: 'ok' } },
  ]);
});

test('sse: events split across chunks at any point, including inside CRLF', () => {
  const whole = 'event: stage\r\ndata: {"stage":"checking"}\r\n\r\nevent: result\r\ndata: {"n":1}\r\n\r\n';
  for (let cut = 1; cut < whole.length; cut++) {
    const got = collect([whole.slice(0, cut), whole.slice(cut)]);
    assert.equal(got.length, 2, `cut at ${cut}`);
    assert.deepEqual(got[1], { event: 'result', data: { n: 1 } });
  }
});

test('sse: an incomplete event is held back until its blank line arrives', () => {
  assert.equal(collect(['event: result\ndata: {"a":1}\n']).length, 0);
});

test('sse: non-JSON data yields null data instead of throwing', () => {
  assert.deepEqual(collect(['event: x\ndata: not json\n\n']), [{ event: 'x', data: null }]);
});

test('markdown: paragraphs, lists and bold', () => {
  const blocks = parseBlocks('Intro **line**.\n\n- one\n- two **b**\n\n1. first\n2. second\n\nEnd');
  assert.deepEqual(blocks.map((b) => b.type), ['p', 'list', 'list', 'p']);
  assert.deepEqual(blocks[0].lines[0], [{ text: 'Intro ' }, { text: 'line', bold: true }, { text: '.' }]);
  assert.equal(blocks[1].ordered, false);
  assert.equal(blocks[1].items.length, 2);
  assert.equal(blocks[2].ordered, true);
});

test('markdown: a list directly after a sentence is still a list; * and bullets work', () => {
  const blocks = parseBlocks('Skills:\n* React\n• Node.js');
  assert.deepEqual(blocks.map((b) => b.type), ['p', 'list']);
  assert.equal(blocks[1].items.length, 2);
});

test('markdown: markup characters are data, never HTML', () => {
  const blocks = parseBlocks('<img src=x onerror=alert(1)> **<b>hi</b>**');
  assert.equal(blocks[0].lines[0][0].text, '<img src=x onerror=alert(1)> ');
  assert.deepEqual(blocks[0].lines[0][1], { text: '<b>hi</b>', bold: true });
});

test('markdown: unmatched ** and empty input are handled', () => {
  assert.deepEqual(parseInline('a ** b'), [{ text: 'a ** b' }]);
  assert.deepEqual(parseBlocks(''), []);
  assert.deepEqual(parseBlocks(null), []);
});

test('format: wait and first name', () => {
  assert.equal(formatWait(1), '1 second');
  assert.equal(formatWait(23), '23 seconds');
  assert.equal(formatWait(61), '2 minutes');
  assert.equal(formatWait(3599), '60 minutes');
  assert.equal(formatWait(3600), '1 hour');
  assert.equal(formatWait(7300), '3 hours');
  assert.equal(firstNameOf('Tanmay Khandelwal'), 'Tanmay');
  assert.equal(firstNameOf('  '), 'Tanmay');
  assert.equal(firstNameOf(undefined, 'the candidate'), 'the candidate');
});

test('starters: per profile, always full questions, with a default', () => {
  for (const key of ['personal', 'fullstack', 'aiml', undefined, 'portfolio']) {
    const chips = startersFor(key, 'Tanmay');
    assert.ok(chips.length >= 4);
    for (const c of chips) assert.ok(c.message.includes('Tanmay') && c.message.length > 15, c.message);
  }
  assert.notDeepEqual(startersFor('aiml', 'T'), startersFor('fullstack', 'T'));
});

import { failure } from './errors.js';

test('errors: server problems get our wording, never the raw "Internal Server Error"', () => {
  const r = failure(500, { error: 'Internal Server Error', message: 'x', code: 'server_error' });
  assert.equal(r.code, 'server_error');
  assert.match(r.error, /ran into a problem/);
  assert.doesNotMatch(r.error, /Internal Server Error/);
  assert.match(failure(500, null).error, /ran into a problem/); // HTML error page, no JSON body
});

test('errors: rate limits and the injection block show the backend text and carry retryAfter', () => {
  const r = failure(429, { error: 'Wait 12 seconds.', code: 'rate_limited', reason: 'ip', retryAfter: 12 });
  assert.deepEqual([r.error, r.code, r.retryAfter], ['Wait 12 seconds.', 'rate_limited', 12]);

  const blocked = failure(429, { error: "I can't help with that request.", code: 'blocked' });
  assert.equal(blocked.error, "I can't help with that request.");
  assert.equal(blocked.retryAfter, 0);

  assert.match(failure(429, null).error, /wait a moment/i); // 429 with no body
});

test('errors: validation and unknown failures', () => {
  assert.match(failure(400, { error: 'Validation Error', code: 'validation' }).error, /shorter message/);
  assert.equal(failure(404, { error: 'Not Found' }).code, 'error');
  assert.equal(failure(429, { retryAfter: -5, code: 'busy', error: 'Busy' }).retryAfter, 0);
});
