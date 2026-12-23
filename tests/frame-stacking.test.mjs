// A mark a person draws in a screen shows above the screen's filled shapes (T-038).
//
// The editor puts what a person draws inside a frame directly below that frame in the stacking
// order (Excalidraw's Scene.insertElement). An agent's frame comes first and its contents after, so
// a ring round a filled button was saved, attributed and invisible. The tab therefore holds every
// frame after its members (frontend/src/utils/scene.ts), which is the order the editor itself uses.
// The browser side is tests/browser/frame-marks.spec.mjs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'core');
const { loadExcalidrawNode } = await import(pathToFileURL(join(dist, 'render', 'excalidraw-node', 'dom.js')).href);
const { prepareServerScene, prepareSceneUpdate } = await loadExcalidrawNode();

const frame = (id, x) => ({ id, type: 'frame', x, y: 0, width: 400, height: 300, name: id });
const button = (id, x, frameId, text = 'Save') => ({
  id, type: 'rectangle', x, y: 40, width: 120, height: 44, backgroundColor: '#74c0fc',
  label: { text }, ...(frameId ? { frameId } : {})
});
const scene = () => prepareServerScene([
  frame('s1', 0), button('s1-a', 20, 's1'), button('s1-b', 160, 's1'),
  frame('s2', 600), button('s2-a', 620, 's2'),
  button('loose', 1200)
]);
const at = (elements, id) => elements.findIndex(el => el.id === id);
const labelAt = (elements, id) => elements.findIndex(el => el.containerId === id);

test('a loaded frame comes after its members and their labels', () => {
  const elements = scene();
  for (const [frameId, members] of [['s1', ['s1-a', 's1-b']], ['s2', ['s2-a']]]) {
    for (const id of members) {
      assert.ok(at(elements, frameId) > at(elements, id), `${frameId} is below ${id}`);
      assert.ok(at(elements, frameId) > labelAt(elements, id), `${frameId} is below ${id}'s label`);
    }
  }
});

test('nothing but the frames changes place', () => {
  const order = scene().filter(el => el.type === 'rectangle').map(el => el.id);
  assert.deepEqual(order, ['s1-a', 's1-b', 's2-a', 'loose']);
});

test('a component an agent adds later goes below the frame too', () => {
  const next = prepareSceneUpdate(scene(), [button('s1-c', 270, 's1')], [], { refreshDimensions: true });
  assert.ok(at(next, 's1') > at(next, 's1-c'));
  assert.ok(at(next, 's1') > labelAt(next, 's1-c'));
});

test('a frame already above its members stays where it is', () => {
  const elements = prepareServerScene([button('a', 20, 's1'), frame('s1', 0), button('loose', 1200)]);
  assert.deepEqual(elements.filter(el => el.type !== 'text').map(el => el.id), ['a', 's1', 'loose']);
});
