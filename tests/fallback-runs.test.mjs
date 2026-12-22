// A symbol the bundled face lacks no longer takes its whole label into another face.
//
// resvg picks a font per text chunk. "◔ Goals" in Helvetica came out in a serif and "¶ Front
// matter" beside a symbol in a monospace, whichever face on the machine had every glyph; the
// owner's Settings wireframe showed three faces in one page list (2026-12-22).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { isolateFallbackRuns, splitRuns } = await import(pathToFileURL(join(root, 'dist', 'core', 'render', 'fallback-runs.js')).href);
const { renderScene } = await import(pathToFileURL(join(root, 'dist', 'core', 'render', 'index.js')).href);

const FONT = 'Liberation Sans, Segoe UI Emoji';
const svgText = (content, extra = 'text-anchor="start"') => `<text x="100" y="20" font-family="${FONT}" font-size="20px" ${extra}>${content}</text>`;
const chunks = svg => [...svg.matchAll(/<tspan x="([\d.-]+)">([^<]*)<\/tspan>/g)].map(m => [Number(m[1]), m[2]]);

test('a label is cut where the face stops covering it', () => {
  assert.deepEqual(splitRuns('✓ Done ⌘K', `20px ${FONT}`).map(r => [r.text, r.covered]),
    [['✓', false], [' Done ', true], ['⌘', false], ['K', true]]);
});

test('each run starts its own chunk, in order and after the one before', () => {
  const out = chunks(isolateFallbackRuns(svgText('✓ Done ⌘K')));
  assert.deepEqual(out.map(c => c[1].trim()), ['✓', 'Done', '⌘', 'K']);
  assert.equal(out[0][0], 100);
  for (let i = 1; i < out.length; i++) assert.ok(out[i][0] > out[i - 1][0], `chunk ${i}`);
});

test('a centred label stays centred on its x', () => {
  const svg = isolateFallbackRuns(svgText('✓✓ab✓✓', 'text-anchor="middle"'));
  assert.match(svg, /text-anchor="start"/);
  const starts = chunks(svg).map(c => c[0]);
  // Symmetric text: the middle of its outer runs is the anchor.
  assert.ok(Math.abs((starts[0] + starts[2] + 40) / 2 - 100) < 0.01, starts.join(' '));
});

test('text the face covers whole, or not at all, or that reads right to left, is untouched', () => {
  for (const content of ['Plain &amp; simple', '你好', 'שלום ✓ abc']) {
    assert.equal(isolateFallbackRuns(svgText(content)), svgText(content));
  }
});

test('escaped characters survive the rewrite', () => {
  assert.match(isolateFallbackRuns(svgText('✓ a &lt; b &amp; c')), />a &lt; b &amp; c</);
});

test('in the PNG, the words beside a symbol are the pixels of the words alone', async () => {
  // Same words, same place: with the fault, the first image's words were another face.
  const text = (id, x, content) => ({ id, type: 'text', x, y: 10, width: 200, height: 25, text: content, fontSize: 20, fontFamily: 2, strokeColor: '#000000' });
  const pad = { id: 'pad', type: 'rectangle', x: 0, y: 0, width: 260, height: 50, strokeColor: '#ffffff', roughness: 0, roundness: null };
  const png = async els => (await renderScene({ elements: [pad, ...els], files: {} }, { format: 'png', scale: 1, padding: 0, systemFonts: true })).data;
  const together = await png([text('a', 10, '✓ Goals')]);
  // '✓' reserves 1em (20px) and the space 0.278em, which is where the words start on their own.
  const apart = await png([text('b', 10, '✓'), text('c', 10 + 20 + 20 * 569 / 2048, 'Goals')]);
  assert.equal(together, apart);
});
