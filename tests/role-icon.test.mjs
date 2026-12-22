// The strokes that draw a declared icon are parts of it, not components (found by capturing a
// running page as a drawing, 2026-12-22: 62 strokes read as 62 dividers).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { readWireframe, scoreWireframe } = await import(pathToFileURL(join(root, 'dist', 'core', 'wireframe.js')).href);

const frame = { id: 's1', type: 'frame', name: 'S1 — Bar', x: 0, y: 0, width: 400, height: 300 };
const icon = extra => ({ id: 'plus', type: 'rectangle', x: 20, y: 20, width: 24, height: 24, frameId: 's1', role: 'icon', ...extra });
const stroke = (id, x, y, points, extra) => ({ id, type: 'line', x, y, points, frameId: 's1', groupIds: ['g'], ...extra });
const ring = stroke('ring', 22, 22, [[0, 0], [20, 0], [20, 20], [0, 20], [0, 0]]);
const bar = stroke('bar', 27, 32, [[0, 0], [10, 0]]);
const read = els => readWireframe([frame, ...els]);
const find = (model, id) => model.screens[0].children.find(n => n.id === id);

test('strokes are parts, one inside another included', () => {
  const model = read([icon(), ring, bar]);
  assert.deepEqual(find(model, 'plus').children, []);
  assert.deepEqual(find(model, 'plus').parts.map(n => n.id).sort(), ['bar', 'ring']);
  assert.equal(scoreWireframe(model).components, scoreWireframe(read([icon()])).components);
});

test('text and a declared shape on an icon stay components', () => {
  const count = { id: 'count', type: 'text', x: 30, y: 24, width: 8, height: 12, text: '2', fontSize: 10, frameId: 's1' };
  const rule = stroke('rule', 24, 40, [[0, 0], [16, 0]], { role: 'divider' });
  assert.deepEqual(find(read([icon(), ring, count, rule]), 'plus').children.map(n => n.id).sort(), ['count', 'rule']);
});

test('a line in a box that is not an icon is still a divider', () => {
  const model = read([icon({ role: 'card', width: 200, height: 120 }), stroke('rule', 40, 60, [[0, 0], [160, 0]])]);
  assert.equal(find(model, 'plus').children[0].role, 'divider');
});
