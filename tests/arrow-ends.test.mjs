// A routed arrow's end that was drawn square stays square (T-036).
//
// A bound arrow keeps its waypoints (T-009), but each end was aimed at its shape's centre from the
// waypoint beside it, so an elbow route whose bend was not level with the centre got a diagonal
// last segment.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { squareEnd } = await import(pathToFileURL(join(root, 'dist', 'core', 'arrow-ends.js')).href);

const box = { type: 'rectangle', x: 100, y: 300, width: 200, height: 80 };
const p = (x, y) => ({ x, y });

test('an end drawn straight down or across meets the edge it was drawn to', () => {
  assert.deepEqual(squareEnd(box, p(150, 300), p(150, 220)), p(150, 300), 'from above');
  assert.deepEqual(squareEnd(box, p(150, 380), p(150, 460)), p(150, 380), 'from below');
  assert.deepEqual(squareEnd(box, p(100, 320), p(40, 320)), p(100, 320), 'from the left');
  assert.deepEqual(squareEnd(box, p(300, 320), p(400, 320)), p(300, 320), 'from the right');
});

test('the edge is the shape\'s, wherever the caller put the end along the line', () => {
  assert.deepEqual(squareEnd(box, p(150, 340), p(150, 220)), p(150, 300), 'drawn to the middle');
  assert.deepEqual(squareEnd(box, p(150, 292), p(150, 220)), p(150, 300), 'drawn a gap short');
});

test('an ellipse and a diamond are met on their outline, not on their box', () => {
  const at = type => squareEnd({ ...box, type }, p(150, 300), p(150, 220));
  assert.equal(at('diamond').y, 320);
  assert.ok(Math.abs(at('ellipse').y - (340 - 40 * Math.sqrt(0.75))) < 1e-9);
});

test('no square end where there is none to keep', () => {
  assert.equal(squareEnd(box, p(180, 300), p(150, 220)), null, 'drawn at a slant');
  assert.equal(squareEnd(box, p(60, 300), p(60, 220)), null, 'the line misses the shape');
  assert.equal(squareEnd(box, p(150, 300), p(150, 340)), null, 'the bend is inside the shape');
  assert.equal(squareEnd(box, p(150, 220), p(150, 220)), null, 'no segment at all');
  assert.equal(squareEnd({ ...box, angle: 0.5 }, p(150, 300), p(150, 220)), null, 'a turned shape');
});
