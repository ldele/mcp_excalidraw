// A dialog and an open menu have roles of their own, and the reading says where they sit (T-034).
//
// Drawn over its screen, a dialog read `card?` and took in whatever screen content happened to lie
// under it. `dialog` and `menu` are declared only, never inferred. A painted one hides what was
// drawn before it, so that stays the screen's; what was drawn after it, inside it, is its own.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { readWireframe, scoreWireframe, formatWireframe } =
  await import(pathToFileURL(join(root, 'dist', 'core', 'wireframe.js')).href);
const { COMPONENT_ROLES } = await import(pathToFileURL(join(root, 'dist', 'types.js')).href);

const inFrame = el => ({ frameId: 's01', strokeColor: '#14130f', backgroundColor: 'transparent', ...el });
const rect = (id, x, y, width, height, extra) => inFrame({ id, type: 'rectangle', x, y, width, height, ...extra });
const text = (id, x, y, words, fontSize, extra) =>
  inFrame({ id, type: 'text', x, y, width: words.length * fontSize * 0.5, height: fontSize * 1.25, text: words, fontSize, ...extra });

const frame = { id: 's01', type: 'frame', name: 'S01 — Book', x: 0, y: 0, width: 1200, height: 760 };
const page = [
  text('title', 32, 24, 'The book', 26),
  rect('row-1', 400, 300, 200, 40, { role: 'list-item', backgroundColor: '#ffffff', label: { text: 'Chapter 1' } }),
  rect('row-2', 400, 348, 200, 40, { role: 'list-item', backgroundColor: '#ffffff', label: { text: 'Chapter 2' } })
];
const dialog = extra => rect('dlg', 360, 230, 480, 300, { role: 'dialog', backgroundColor: '#ffffff', ...extra });
const inside = [
  text('dlg-h', 384, 250, 'Book format', 22),
  rect('dlg-ok', 700, 470, 120, 40, { role: 'button', backgroundColor: '#1971c2', label: { text: 'Apply' } })
];
const find = (model, id) => {
  const walk = nodes => { for (const n of nodes) { if (n.id === id) return n; const hit = walk(n.children); if (hit) return hit; } };
  return walk(model.roots);
};
const ids = node => node.children.map(child => child.id);

test('dialog and menu are roles the API accepts', () => {
  assert.ok(COMPONENT_ROLES.includes('dialog'));
  assert.ok(COMPONENT_ROLES.includes('menu'));
});

test('a dialog holds what was drawn on it; what it covers stays the screen\'s', () => {
  const model = readWireframe([frame, ...page, dialog(), ...inside]);
  assert.deepEqual(ids(find(model, 'dlg')), ['dlg-h', 'dlg-ok']);
  assert.deepEqual(ids(find(model, 's01')), ['title', 'row-1', 'row-2', 'dlg'], 'the dialog reads last');
  const score = scoreWireframe(model);
  assert.deepEqual([score.fallbacks, score.inferred, score.orphans], [0, 0, 0]);
});

test('the reading names the dialog by its heading and says where it sits', () => {
  const out = formatWireframe(readWireframe([frame, ...page, dialog(), ...inside]));
  assert.match(out, /4\. dialog "Book format"  \[dlg\] rectangle 480x300 · fill #ffffff · over \[s01\], centre\n/);
  assert.match(out, /4\.1\. heading "Book format"/);
});

test('a covered card, under or beside the dialog\'s own content, never takes that content', () => {
  const under = rect('under', 660, 440, 170, 80, { role: 'card' });
  const wide = rect('wide', 600, 400, 400, 200, { role: 'card' });
  for (const card of [under, wide]) {
    const model = readWireframe([frame, ...page, card, dialog(), ...inside]);
    assert.deepEqual(ids(find(model, 'dlg')), ['dlg-h', 'dlg-ok'], card.id);
    assert.deepEqual(ids(find(model, card.id)), [], card.id);
  }
});

test('a card drawn on the dialog nests its own content, not what the dialog covers', () => {
  const panel = rect('dlg-card', 380, 290, 440, 160, { role: 'card', backgroundColor: '#fbfaf8' });
  const model = readWireframe([frame, ...page, dialog(), panel, text('dlg-t', 400, 400, 'A5', 14), ...inside]);
  assert.deepEqual(ids(find(model, 'dlg-card')), ['dlg-t']);
  assert.ok(ids(find(model, 's01')).includes('row-1'));
});

test('a dialog with no fill hides nothing, so geometry decides as for any box', () => {
  const model = readWireframe([frame, ...inside, dialog({ backgroundColor: 'transparent' })]);
  assert.deepEqual(ids(find(model, 'dlg')), ['dlg-h', 'dlg-ok']);
});

test('a dialog belongs to the screen, not to the panel it happens to cover', () => {
  const panel = rect('main', 200, 80, 980, 660, { role: 'panel' });
  const model = readWireframe([frame, panel, ...page, dialog(), ...inside]);
  assert.ok(ids(find(model, 's01')).includes('dlg'));
  assert.ok(!ids(find(model, 'main')).includes('dlg'));
});

test('an open menu reads under its own role, and one opened from a dialog belongs to the dialog', () => {
  const row = (id, y) => rect(id, 408, y, 180, 28, { role: 'list-item', backgroundColor: '#ffffff', label: { text: id } });
  const menu = rect('men', 400, 300, 196, 120, { role: 'menu', backgroundColor: '#ffffff' });
  const model = readWireframe([frame, ...page, dialog(), ...inside, menu, row('A5', 308), row('A4', 340)]);
  assert.deepEqual(ids(find(model, 'men')), ['A5', 'A4']);
  assert.deepEqual(ids(find(model, 'dlg')), ['dlg-h', 'dlg-ok', 'men']);
  const top = rect('file', 0, 40, 200, 120, { role: 'menu', backgroundColor: '#ffffff' });
  assert.match(formatWireframe(readWireframe([frame, ...page, top])), /menu  \[file\] [^\n]* · over \[s01\], top left/);
});

test('a dialog in a rectangle screen, or in no screen at all', () => {
  const bare = list => list.map(({ frameId, ...el }) => el);
  const screen = { id: 'r', type: 'rectangle', x: 0, y: 0, width: 1200, height: 760, strokeColor: '#14130f', backgroundColor: 'transparent' };
  const model = readWireframe([screen, ...bare([...page, dialog(), ...inside])]);
  assert.deepEqual(ids(find(model, 'r')), ['title', 'row-1', 'row-2', 'dlg']);
  const alone = readWireframe(bare([dialog(), ...inside]));
  assert.equal(alone.roots[0].role, 'dialog');
  assert.doesNotMatch(formatWireframe(alone), /· over/);
});

test('a dialog\'s heading does not name its screen', () => {
  const screen = { id: 'r', type: 'rectangle', x: 0, y: 0, width: 1200, height: 760, strokeColor: '#14130f', backgroundColor: 'transparent' };
  const model = readWireframe([screen, ...[dialog(), ...inside].map(({ frameId, ...el }) => el)]);
  assert.equal(scoreWireframe(model).unnamedScreens, 1);
});

test('lying over the screen is not a drawing fault', () => {
  const model = readWireframe([frame, ...page, dialog({ y: 330 }), ...inside.map(el => ({ ...el, y: el.y + 100 }))]);
  assert.deepEqual(model.lint.filter(f => f.elementId === 'dlg' || f.relatedId === 'dlg'), []);
});

test('neither is ever inferred: the same box undeclared is still a guess at a card', () => {
  const model = readWireframe([frame, dialog({ role: undefined }), ...inside]);
  assert.equal(find(model, 'dlg').role, 'card');
  assert.equal(find(model, 'dlg').inferred, true);
});
