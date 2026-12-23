// The review panel's list says what the reading says, in a person's words (src/core/review-list.ts).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', 'dist', 'core');
const { reviewList } = await import(pathToFileURL(join(dist, 'review-list.js')).href);
const { readWireframe } = await import(pathToFileURL(join(dist, 'wireframe.js')).href);

const screen = (id, x, name) => ({ id, type: 'frame', x, y: 0, width: 600, height: 400, name, origin: 'agent' });
const shape = (id, x, y, w, h, role, frameId, label) => ({
  id, type: 'rectangle', x, y, width: w, height: h, role, frameId, origin: 'agent',
  backgroundColor: '#ffffff', strokeColor: '#d7d5cc', ...(label ? { label: { text: label } } : {})
});
const ring = (id, x, y, w, h, strokeColor) =>
  ({ id, type: 'ellipse', x, y, width: w, height: h, strokeColor, backgroundColor: 'transparent', origin: 'human' });
const scene = (...more) => [
  screen('s1', 0, 'S1 — Cart'), shape('pay', 40, 40, 160, 44, 'button', 's1', 'Pay now'),
  shape('total', 40, 120, 300, 120, 'card', 's1'),
  { id: 'total-t', type: 'text', x: 60, y: 140, width: 100, height: 20, text: 'Total', fontSize: 14, frameId: 's1', origin: 'agent' },
  screen('s2', 900, 'S2 — Receipt'), shape('print', 940, 40, 160, 44, 'button', 's2', 'Print'),
  ...more
];

test('a mark is listed with what it asks for, its match and its screen', () => {
  const { marks } = reviewList(scene(ring('r', 30, 30, 180, 64, '#1971c2')));
  assert.deepEqual(marks, [{
    id: 'r', intent: 'question', color: '#1971c2', relation: 'Circles',
    targetId: 'pay', target: 'button “Pay now”', screen: 'S1 — Cart'
  }]);
});

test('a colour outside the legend asks for a change', () => {
  assert.equal(reviewList(scene(ring('r', 30, 30, 180, 64, '#1e1e1e'))).marks[0].intent, 'change');
});

test('a component with no words of its own is named by what it holds', () => {
  assert.equal(reviewList(scene(ring('r', 30, 110, 320, 140, '#e03131'))).marks[0].target, 'card with “Total”');
});

test('marks come screen by screen, whatever order they were drawn in', () => {
  const { marks } = reviewList(scene(ring('second', 930, 30, 180, 64, '#e03131'), ring('first', 30, 30, 180, 64, '#e03131')));
  assert.deepEqual(marks.map(m => m.id), ['first', 'second']);
});

test('approved screens are counted', () => {
  const box = { id: 's1-approval', type: 'rectangle', x: 460, y: 16, width: 120, height: 36, frameId: 's1', origin: 'agent' };
  const tick = { id: 't', type: 'freedraw', x: 480, y: 24, width: 20, height: 16, points: [[0, 0], [20, 16]], origin: 'human' };
  const { screens, approved, marks } = reviewList(scene(box, tick));
  assert.deepEqual([screens, approved, marks.length], [2, 1, 0]);
});

test('a finding names components, not ids, errors first', () => {
  const { findings } = reviewList(scene(
    { id: 'tiny', type: 'text', x: 60, y: 300, width: 60, height: 10, text: 'Terms', fontSize: 8, frameId: 's1', origin: 'agent' },
    shape('foot', 0, 340, 400, 60, 'card', 's1'),
    { ...shape('strip', 0, 0, 29, 29, undefined, 's1'), x: 500, y: 300 }));
  assert.ok(findings.length >= 2, JSON.stringify(findings));
  assert.equal(findings[0].severity, 'error');
  assert.equal(findings.at(-1).severity, 'advisory');
  assert.match(findings.at(-1).message, /Terms/);
  for (const { message } of findings) assert.doesNotMatch(message, /\[(tiny|foot|strip|s1)\]/);
});

test('on every stored drawing the list holds exactly the reading\'s marks and findings', () => {
  const fixtures = join(here, 'fixtures');
  for (const file of readdirSync(fixtures).filter(f => f.endsWith('.excalidraw'))) {
    const { elements } = JSON.parse(readFileSync(join(fixtures, file), 'utf8'));
    const model = readWireframe(elements);
    const list = reviewList(elements);
    assert.deepEqual(new Map(list.marks.map(m => [m.id, m.targetId])),
      new Map(model.markup.map(m => [m.id, m.targetId])), file);
    assert.equal(list.findings.length, model.lint.length, file);
  }
});
