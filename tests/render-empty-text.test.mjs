// An empty text element draws nothing and breaks nothing (T-037).
//
// Excalidraw's restore marks a text with no characters as deleted, and the check that no element
// was lost then refused the whole scene: no PNG, and a browser tab that could not load the canvas.
// An empty table cell from a generator is enough.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { renderScene } = await import(pathToFileURL(join(root, 'dist', 'core', 'render', 'index.js')).href);

const frame = { id: 'f', type: 'frame', name: 'F', x: 0, y: 0, width: 400, height: 300 };
const word = { id: 'w', type: 'text', frameId: 'f', x: 20, y: 20, width: 60, height: 25, text: 'Cell', fontSize: 20, fontFamily: 2, strokeColor: '#000000' };
const png = elements => renderScene({ elements, files: {} }, { format: 'png' });

test('a scene with an empty text renders as the scene without it', async () => {
  const without = (await png([frame, word])).data;
  const empty = { ...word, id: 'e', text: '', x: 200 };
  assert.equal((await png([frame, word, empty])).data, without, 'with a size');
  const { width, height, ...unsized } = empty;
  assert.equal((await png([frame, word, unsized])).data, without, 'with none, as an agent adds it');
});

test('one bound to a shape leaves the shape drawn', async () => {
  const box = { id: 'b', type: 'rectangle', frameId: 'f', x: 20, y: 100, width: 100, height: 40, strokeColor: '#000000', roughness: 0 };
  const bound = { ...word, id: 'b-label', text: '', containerId: 'b', x: 40, y: 110 };
  const { data } = await png([frame, { ...box, boundElements: [{ type: 'text', id: 'b-label' }] }, bound]);
  assert.equal(data, (await png([frame, box])).data);
});
