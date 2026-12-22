// A wireframe is drawn as the interface it stands for, not as a sketch (ADR-008).
//
// On 2026-12-22 every rectangle and ellipse in six wireframes from five projects had Excalidraw's
// default corner, 32px on anything wide, and most its hand-drawn double stroke: headers, sidebars
// and cards read as balloons. A declared role now brings its own corner and a clean 1px line, and
// `look` gives an existing drawing the same, without touching the reading or a person's marks.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = file => import(pathToFileURL(join(root, 'dist', ...file.split('/'))).href);
const { prepareElement } = await load('core/normalize.js');
const { productLook, withProductLook } = await load('core/product-look.js');
const { readWireframe, scoreWireframe, formatWireframe } = await load('core/wireframe.js');
const { prepareScene } = await load('core/render/excalidraw-node/index.js');
const { expandElementsForExport } = await load('core/expand-elements.js');

const box = extra => ({ type: 'rectangle', x: 0, y: 0, width: 300, height: 44, ...extra });

describe('a new component with a declared role', () => {
  test('is drawn with a clean 1px line and its role\'s corner', () => {
    const button = prepareElement(box({ role: 'button', text: 'Save' }));
    assert.equal(button.roughness, 0);
    assert.equal(button.strokeWidth, 1);
    assert.deepEqual(button.roundness, { type: 3, value: 6 });
    assert.equal(prepareElement(box({ role: 'sidebar' })).roundness, null);
  });

  test('keeps every value its author gave', () => {
    const el = prepareElement(box({ role: 'card', roughness: 2, strokeWidth: 3, roundness: { type: 3, value: 20 } }));
    assert.deepEqual([el.roughness, el.strokeWidth, el.roundness], [2, 3, { type: 3, value: 20 }]);
    assert.equal(prepareElement(box({ role: 'card', roundness: null })).roundness, null);
  });

  test('a row and a field start their label at the left; a button keeps its centre', () => {
    assert.equal(prepareElement(box({ role: 'list-item', text: 'Inbox' })).label.textAlign, 'left');
    assert.equal(prepareElement(box({ role: 'input', text: 'Email' })).label.textAlign, 'left');
    assert.equal(prepareElement(box({ role: 'input', text: 'Email', textAlign: 'center' })).label.textAlign, 'center');
    assert.equal(prepareElement(box({ role: 'button', text: 'Save' })).label.textAlign, undefined);
  });

  test('a shape with no role is Excalidraw\'s own, as before', () => {
    const el = prepareElement(box({ text: 'A step in a flowchart' }));
    for (const key of ['roughness', 'strokeWidth', 'roundness']) assert.equal(el[key], undefined, key);
  });

  test('the page keeps the corner: its scene restore does not put the default back', async () => {
    const [drawn] = await prepareScene([prepareElement(box({ id: 'b', role: 'button', text: 'Save' }))]);
    assert.deepEqual(drawn.roundness, { type: 3, value: 6 });
    assert.equal(drawn.roughness, 0);
  });
});

describe('a square corner', () => {
  // `roundness: null` means square, and the export took it for "not given" and wrote the default
  // corner back: a Settings drawing's sidebar and title strip came out as balloons (2026-12-22).
  const sidebar = prepareElement(box({ id: 'nav', role: 'sidebar' }));

  test('stays square in an export', () => {
    assert.equal(expandElementsForExport([sidebar]).find(el => el.id === 'nav').roundness, null);
  });

  test('stays square in the page', async () => {
    const [drawn] = await prepareScene([sidebar]);
    assert.equal(drawn.roundness, null);
  });

  test('a shape that says nothing still gets the editor\'s default in an export', () => {
    assert.deepEqual(expandElementsForExport([box({ id: 'plain' })]).find(el => el.id === 'plain').roundness, { type: 3 });
  });
});

describe('look, on a drawing that exists', () => {
  const inS1 = el => ({ frameId: 's1', origin: 'agent', roughness: 1, strokeWidth: 2, roundness: { type: 3 }, ...el });
  const scene = [
    { id: 's1', type: 'frame', name: 'S1 — Inbox', x: 0, y: 0, width: 800, height: 600 },
    inS1(box({ id: 'nav', width: 200, height: 600, role: 'sidebar' })),
    inS1(box({ id: 'row', x: 10, y: 60, width: 180, role: 'list-item', boundElements: [{ type: 'text', id: 'row-label' }] })),
    { id: 'row-label', type: 'text', x: 80, y: 70, width: 40, height: 18, text: 'Inbox', containerId: 'row', textAlign: 'center', origin: 'agent', frameId: 's1' },
    inS1(box({ id: 'chosen', x: 240, y: 60, role: 'card', height: 200, roundness: { type: 3, value: 24 }, strokeWidth: 4 })),
    inS1(box({ id: 's1-approval', x: 660, y: 16, width: 120, height: 36 })),
    { id: 'ring', type: 'ellipse', x: 230, y: 50, width: 330, height: 220, origin: 'human', roughness: 1, strokeWidth: 2, strokeColor: '#e03131', backgroundColor: 'transparent' }
  ];
  const sets = new Map(productLook(scene).map(u => [u.id, u.set]));

  test('cleans the components and aligns a row\'s label', () => {
    assert.deepEqual(sets.get('nav'), { roughness: 0, strokeWidth: 1, roundness: null });
    assert.deepEqual(sets.get('row'), { roughness: 0, strokeWidth: 1, roundness: { type: 3, value: 6 } });
    assert.deepEqual(sets.get('row-label'), { textAlign: 'left', x: 15 });
  });

  test('keeps a corner and a line somebody chose', () => {
    assert.deepEqual(sets.get('chosen'), { roughness: 0 });
  });

  test('leaves a person\'s mark, the approval box and the frame alone', () => {
    for (const id of ['ring', 's1-approval', 's1']) assert.equal(sets.has(id), false, id);
  });

  test('a second pass changes nothing', () => {
    assert.equal(withProductLook(withProductLook(scene).elements).changed, 0);
  });

  test('no stored drawing reads differently after it', () => {
    const dir = join(root, 'tests', 'fixtures');
    for (const file of readdirSync(dir).filter(f => f.endsWith('.excalidraw'))) {
      const { elements } = JSON.parse(readFileSync(join(dir, file), 'utf-8'));
      assert.equal(formatWireframe(readWireframe(withProductLook(elements).elements)), formatWireframe(readWireframe(elements)), file);
    }
  });

  test('the command writes --out and leaves its input as it was', () => {
    const dir = mkdtempSync(join(tmpdir(), 'look-'));
    try {
      const input = join(dir, 'in.excalidraw');
      const before = JSON.stringify({ type: 'excalidraw', elements: scene, files: { f: 1 } });
      writeFileSync(input, before);
      const cli = (...args) => execFileSync(process.execPath, [join(root, 'dist', 'bin.js'), 'look', ...args], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      cli(input, '--out', join(dir, 'out.excalidraw'));
      assert.equal(readFileSync(input, 'utf-8'), before);
      const out = JSON.parse(readFileSync(join(dir, 'out.excalidraw'), 'utf-8'));
      assert.deepEqual(out.files, { f: 1 });
      assert.equal(out.elements.find(el => el.id === 'nav').roundness, null);
      assert.throws(() => cli(input), /needs --out/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('what is drawn inside a declared chart', () => {
  const frame = { id: 's1', type: 'frame', name: 'S1 — Report', x: 0, y: 0, width: 800, height: 600 };
  const plot = extra => ({ id: 'plot', type: 'rectangle', x: 40, y: 80, width: 400, height: 200, label: { text: 'Revenue · 8 months' }, frameId: 's1', ...extra });
  const bars = [0, 1, 2].map(i => ({ id: `bar-${i}`, type: 'rectangle', x: 60 + i * 60, y: 160, width: 40, height: 110, backgroundColor: '#1971c2', frameId: 's1' }));
  const axis = { id: 'axis', type: 'text', x: 60, y: 90, width: 60, height: 14, text: '€ thousand', fontSize: 11, frameId: 's1' };
  const menu = { id: 'range', type: 'rectangle', x: 340, y: 90, width: 80, height: 28, role: 'button', label: { text: '8 months' }, frameId: 's1' };
  const read = els => readWireframe([frame, ...els]);
  const idsUnder = model => model.screens[0].children.find(n => n.id === 'plot').children.map(n => n.id).sort();

  test('its bars are parts of it; its text and a declared control stay', () => {
    const model = read([plot({ role: 'chart' }), ...bars, axis, menu]);
    assert.deepEqual(idsUnder(model), ['axis', 'range']);
    assert.equal(scoreWireframe(model).fallbacks, 0);
  });

  test('look cleans the bars too', () => {
    const changed = productLook([frame, plot({ role: 'chart' }), ...bars]).map(u => u.id);
    for (const bar of bars) assert.ok(changed.includes(bar.id), bar.id);
  });
});
