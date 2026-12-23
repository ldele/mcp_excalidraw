// A person's mark on a filled component of a screen can be seen (T-038). The order the tab keeps is
// tests/frame-stacking.test.mjs; this draws with the editor's own tools and looks at the pixels.
import { test, expect } from '@playwright/test';

const FILL = '#ffffff';
// The page opens unscrolled at 100%, so a place on the canvas is the same place in the window.
const screen = [
  { id: 's1', type: 'frame', x: 400, y: 200, width: 600, height: 400, name: 'S1' },
  { id: 'bar', type: 'rectangle', x: 400, y: 200, width: 600, height: 200, frameId: 's1',
    backgroundColor: FILL, fillStyle: 'solid', role: 'header' },
  { id: 'save', type: 'rectangle', x: 600, y: 260, width: 200, height: 80, frameId: 's1',
    backgroundColor: FILL, fillStyle: 'solid', role: 'button' }
];

// How many reddish pixels the drawing shows in a box of the page.
const redIn = (page, box) => page.evaluate(({ x, y, width, height }) => {
  const canvas = document.querySelector('canvas.excalidraw__canvas.static');
  const rect = canvas.getBoundingClientRect();
  const scale = canvas.width / rect.width;
  const { data } = canvas.getContext('2d').getImageData(
    (x - rect.x) * scale, (y - rect.y) * scale, width * scale, height * scale);
  let red = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i] > 180 && data[i + 1] < 120 && data[i + 2] < 120) red++;
  return red;
}, box);

test.beforeEach(async ({ request }) => {
  expect((await request.delete('/api/elements/clear')).ok()).toBeTruthy();
});

test('a stroke on a filled button shows on top of it', async ({ page, request }) => {
  expect((await request.post('/api/elements/batch', { data: { elements: screen } })).ok()).toBeTruthy();
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sync to Backend', exact: true })).toBeEnabled();

  await page.getByTitle(/^Draw/).click();
  await page.locator('[title="#e03131"]').first().click();
  const [x, y] = [700, 300]; // the middle of the button
  await page.mouse.move(x - 40, y);
  await page.mouse.down();
  for (let i = -40; i <= 40; i += 5) await page.mouse.move(x + i, y + (i % 10));
  await page.mouse.up();

  await expect.poll(async () => {
    const elements = (await (await request.get('/api/elements')).json()).elements;
    return elements.find(el => el.type === 'freedraw')?.frameId;
  }).toBe('s1');
  expect(await redIn(page, { x: x - 50, y: y - 20, width: 100, height: 40 })).toBeGreaterThan(50);
});
