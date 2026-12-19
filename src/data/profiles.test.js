import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getAllProjects, getProject, profiles } from './profiles.js';
import { CV_PROJECT_IDS } from './cvProjects.js';

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'public');

test('every project has the fields the pages rely on', () => {
  for (const p of getAllProjects()) {
    assert.ok(p.id && p.title && p.description, `${p.id}: id, title and description are required`);
    assert.equal(getProject(p.id)?.id, p.id, `${p.id}: the key must match the id`);
  }
});

test('ids are unique', () => {
  const ids = getAllProjects().map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('local images exist in public/', () => {
  for (const p of getAllProjects()) {
    if (typeof p.image === 'string' && p.image.startsWith('/')) {
      assert.ok(existsSync(path.join(publicDir, p.image)), `${p.id}: missing ${p.image}`);
    }
  }
});

test('links are real URLs or the "#" placeholder', () => {
  for (const p of getAllProjects()) {
    for (const [kind, url] of Object.entries(p.links ?? {})) {
      assert.ok(url === '#' || /^https:\/\//.test(url), `${p.id}: links.${kind} is "${url}"`);
    }
  }
});

test('every project is shown in at least one profile', () => {
  const shown = new Set(
    Object.values(profiles).flatMap((profile) => profile.sections.flatMap((s) => s.projects.map((p) => p.id))),
  );
  const hidden = getAllProjects().filter((p) => !shown.has(p.id)).map((p) => p.id);
  assert.deepEqual(hidden, []);
});

test('metrics and features are well formed where present', () => {
  for (const p of getAllProjects()) {
    for (const m of p.metrics ?? []) assert.ok(m.label && m.value, `${p.id}: metric needs label and value`);
    for (const f of p.features ?? []) assert.ok(f.title && f.desc, `${p.id}: feature needs title and desc`);
  }
});

test('the CV page shows exactly six distinct projects, all of which exist', () => {
  assert.equal(CV_PROJECT_IDS.length, 6);
  assert.equal(new Set(CV_PROJECT_IDS).size, 6);
  for (const id of CV_PROJECT_IDS) assert.ok(getProject(id), `${id} is not a project`);
});
