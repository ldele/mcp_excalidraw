// The review panel (ADR-002: a thin view over the reading). What it lists is
// tests/review-list.test.mjs; this drives it in the page.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { sendState, isSent } = await import(pathToFileURL(join(root, 'dist', 'core', 'send-box.js')).href);
const legend = JSON.parse(readFileSync(
  join(root, 'skills', 'excalidraw-skill', 'references', 'markup-legend.json'), 'utf8')).create;

// The page opens unscrolled at 100%, so a place on the canvas is the same place in the window.
const box = (id, x, y, width, height, role, text) => ({
  id, type: 'rectangle', x, y, width, height, role, frameId: 's1', backgroundColor: '#ffffff',
  fillStyle: 'solid', strokeColor: '#14130f', ...(text ? { label: { text } } : {})
});
const cart = [
  { id: 's1', type: 'frame', x: 300, y: 200, width: 500, height: 400, name: 'S1 — Cart' },
  box('pay', 400, 300, 160, 60, 'button', 'Pay now'),
  { id: 'terms', type: 'text', x: 400, y: 500, text: 'Terms apply', fontSize: 8, frameId: 's1' }
];

const panel = page => page.locator('.review-panel');
const trigger = page => page.getByTitle('Marks and drawing quality');
const elementsOf = async request => (await (await request.get('/api/elements')).json()).elements;

async function open(page, request, elements = [...cart, ...legend]) {
  expect((await request.post('/api/elements/batch', { data: { elements } })).ok()).toBeTruthy();
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sync to Backend', exact: true })).toBeEnabled();
}

async function ringPayNow(page) {
  await page.getByTitle(/^Ellipse/).click();
  await page.locator('[title="#e03131"]').first().click();
  await page.mouse.move(385, 285);
  await page.mouse.down();
  await page.mouse.move(480, 330, { steps: 5 });
  await page.mouse.move(575, 375, { steps: 5 });
  await page.mouse.up();
}

test.beforeEach(async ({ request }) => {
  expect((await request.delete('/api/elements/clear')).ok()).toBeTruthy();
});

test('a drawing with no screens has no panel', async ({ page, request }) => {
  await open(page, request, [{ id: 'lone', type: 'rectangle', x: 0, y: 0, width: 100, height: 60 }]);
  await expect(trigger(page)).toHaveCount(0);
});

test('a mark is listed with its match as soon as it is saved, before the round is sent', async ({ page, request }) => {
  await open(page, request);
  await trigger(page).click();
  await expect(panel(page)).toContainText('0 of 1 screen approved');
  await expect(panel(page)).toContainText('No marks yet');
  await ringPayNow(page);
  const row = panel(page).locator('.review-row');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Change');
  await expect(row).toContainText('Circles button “Pay now”');
  await expect(row).toContainText('S1 — Cart');
  expect(isSent(sendState(await elementsOf(request)))).toBe(false);
});

test('showing a mark does not select it: the next colour picked changes nothing drawn', async ({ page, request }) => {
  await open(page, request);
  await trigger(page).click();
  await ringPayNow(page);
  await page.getByTitle(/^Draw/).click();
  await panel(page).locator('.review-row').click();
  await page.locator('[title="#1971c2"]').first().click();
  await page.waitForTimeout(1800); // longer than the page waits before it saves
  const elements = await elementsOf(request);
  expect(elements.find(el => el.id === 'pay').strokeColor).toBe('#14130f');
  expect(elements.find(el => el.type === 'ellipse').strokeColor).toBe('#e03131');
});

test('findings name the component, and an agent\'s fix clears them', async ({ page, request }) => {
  await open(page, request);
  await trigger(page).click();
  await panel(page).getByRole('tab', { name: 'Quality (1)' }).click();
  await expect(panel(page).locator('.review-row')).toContainText('Terms apply');
  expect((await request.put('/api/elements/terms', { data: { fontSize: 14 } })).ok()).toBeTruthy();
  await expect(panel(page)).toContainText('Nothing found in this drawing.');
});

test('the round is sent from the open panel, which holds the only Send button', async ({ page, request }) => {
  await open(page, request);
  await trigger(page).click();
  const send = page.getByRole('button', { name: 'Send to Claude', exact: true });
  await expect(send).toHaveCount(1);
  await panel(page).getByRole('button', { name: 'Send to Claude', exact: true }).click();
  await expect(panel(page).getByText('Sent', { exact: true })).toBeVisible();
  expect(isSent(sendState(await elementsOf(request)))).toBe(true);
});

// On a phone's width upstream's toolbar runs past the edge by itself (send-button.spec.mjs).
for (const width of [1700, 1280, 1101, 1024, 800, 390]) {
  test(`the controls are on screen and clickable at ${width}px, panel closed and open`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 700 });
    await open(page, request);
    const clickable = async button => {
      await expect(button).toBeInViewport({ ratio: 1 });
      await button.click({ trial: true }); // fails when something else covers it
    };
    const toolbar = width < 730 ? [] : ['Sync to Backend', 'Clear Canvas'];
    const named = name => page.getByRole('button', { name, exact: true });
    for (const button of [...['Send to Claude', ...toolbar].map(named), trigger(page)]) await clickable(button);
    await trigger(page).click();
    await clickable(named('Send to Claude'));
    // Below the docking width the panel lies over the canvas, the toolbar included.
    if (width > 1100) for (const button of [...toolbar.map(named), trigger(page)]) await clickable(button);
  });
}
