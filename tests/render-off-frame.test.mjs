// A shape far outside its frame no longer crashes the PNG renderer.
//
// The frame clips it, so nothing of it is ever drawn; but resvg gives a clipped group a layer no
// more than a few canvases away from the picture, and aborts the process on one beyond that. A page
// captured as a drawing had one: a hidden measuring label 20,000px above its frame (2026-12-22).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { renderScene } = await import(pathToFileURL(join(root, 'dist', 'core', 'render', 'index.js')).href);

const frame = { id: 'f', type: 'frame', name: 'F', x: 0, y: 0, width: 400, height: 300 };
const inFrame = { frameId: 'f', strokeColor: '#000000' };
const text = { ...inFrame, id: 'a', type: 'text', text: 'far', fontSize: 12, fontFamily: 2, width: 20, height: 16 };
const box = { ...inFrame, id: 'b', type: 'rectangle', width: 40, height: 20, backgroundColor: '#000000', fillStyle: 'solid', roughness: 0 };
const png = elements => renderScene({ elements, files: {} }, { format: 'png' });

const far = {
  'text above': { ...text, x: 0, y: -20000 },
  'text below': { ...text, x: 0, y: 20000 },
  'text to the left': { ...text, x: -20000, y: 0 },
  'a box': { ...box, x: 0, y: -20000 },
  'a line': { ...inFrame, id: 'l', type: 'line', x: 0, y: -20000, width: 30, height: 10, points: [[0, 0], [30, 10]] }
};

for (const [name, element] of Object.entries(far)) {
  test(`${name}, far outside its frame, renders as the frame without it`, async () => {
    const [withIt, without] = await Promise.all([png([frame, element]), png([frame])]);
    assert.equal(withIt.data, without.data);
  });
}

test('what the frame shows is still drawn: across the edge, turned, or a line that starts outside', async () => {
  const bare = (await png([frame])).data;
  const shown = {
    'half outside': { ...box, x: -20, y: 40 },
    'turned into view': { ...box, x: 100, y: -75, width: 20, height: 200, angle: 0.3 },
    'turned a quarter into view': { ...box, x: -110, y: 100, width: 20, height: 400, angle: Math.PI / 2 },
    'a line coming in': { ...inFrame, id: 'l', type: 'line', x: -900, y: 50, width: 1000, height: 0, points: [[0, 0], [1000, 0]] }
  };
  for (const [name, element] of Object.entries(shown)) assert.notEqual((await png([frame, element])).data, bare, name);
});

test('a shape outside every frame keeps its place in the picture', async () => {
  const { height } = await png([frame, { ...box, frameId: null, x: 0, y: 600 }]);
  assert.ok(height > 600);
});
