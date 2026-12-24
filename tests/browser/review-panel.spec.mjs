// The review panel (ADR-002: a thin view over the reading). What it lists is
// tests/review-list.test.mjs; this drives it in the page.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { sendState, isSent } = await import(pathToFileURL(join(root, 'dist', 'core', 'send-box.js')).href);
const { readWireframe } = await import(pathToFileURL(join(root, 'dist', 'core', 'wireframe.js')).href);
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
const trigger = page => page.getByTitle('Screens, marks and drawing quality');
const tab = (page, name) => panel(page).getByRole('tab', { name });
const readAsAgent = async request => readWireframe(await elementsOf(request));
async function openMarks(page) {
  await trigger(page).click();
  await tab(page, /^Marks/).click();
}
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

test('a mark is listed with its match at once, without waiting for the save', async ({ page, request }) => {
  await open(page, request);
  await openMarks(page);
  await expect(panel(page)).toContainText('0 of 1 screen approved');
  await expect(panel(page)).toContainText('No marks yet');
  await ringPayNow(page);
  const row = panel(page).locator('.review-row');
  await expect(row).toHaveCount(1, { timeout: 700 }); // the save alone waits 1200 ms
  expect((await elementsOf(request)).some(el => el.type === 'ellipse')).toBe(false);
  await expect(row).toContainText('Change');
  await expect(row).toContainText('Circles button “Pay now”');
  await expect(row).toContainText('S1 — Cart');
  await expect.poll(async () => (await elementsOf(request)).some(el => el.type === 'ellipse')).toBe(true);
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Circles button “Pay now”');
  expect(isSent(sendState(await elementsOf(request)))).toBe(false);
});

test('showing a mark does not select it: the next colour picked changes nothing drawn', async ({ page, request }) => {
  await open(page, request);
  await openMarks(page);
  await ringPayNow(page);
  await page.getByTitle(/^Draw/).click();
  await panel(page).locator('.review-row').click();
  await page.locator('[title="#1971c2"]').first().click();
  await page.waitForTimeout(1800); // longer than the page waits before it saves
  const elements = await elementsOf(request);
  expect(elements.find(el => el.id === 'pay').strokeColor).toBe('#14130f');
  expect(elements.find(el => el.type === 'ellipse').strokeColor).toBe('#e03131');
});

test('a mark is deleted from its row, by the button or the key, and undo brings it back', async ({ page, request }) => {
  await open(page, request);
  await openMarks(page);
  const row = panel(page).locator('.review-row');
  const drawn = async () => (await elementsOf(request)).filter(el => el.type === 'ellipse').length;
  await ringPayNow(page);
  await expect(row).toHaveCount(1);
  await expect.poll(drawn).toBe(1);
  await panel(page).getByRole('button', { name: 'Delete this mark' }).click();
  await expect(panel(page)).toContainText('No marks yet');
  await expect.poll(drawn).toBe(0);
  await page.keyboard.press('Control+z');
  await expect(row).toHaveCount(1);
  await row.focus();
  await page.keyboard.press('Delete');
  await expect(row).toHaveCount(0);
  await expect.poll(drawn).toBe(0);
  expect((await elementsOf(request)).some(el => el.id === 'pay')).toBe(true);
});

for (const [how, extra] of [
  ['a screen with an approval box', [{ ...box('s1-approval', 660, 216, 120, 36), role: undefined, backgroundColor: 'transparent', label: { text: 'Approved' } }]],
  ['a screen with none', []]
]) {
  test(`Approve reads to the agent as a person's approval, and can be taken back: ${how}`, async ({ page, request }) => {
    await open(page, request, [...cart, ...extra, ...legend]);
    await trigger(page).click();
    const approve = panel(page).getByRole('button', { name: 'Approve S1 — Cart' });
    const status = async () => (await readAsAgent(request)).screens[0].approval ?? 'open';
    const before = await status();
    const components = (await readAsAgent(request)).componentCount;
    for (const [pressed, reads, count] of [['true', 'approved', '1 of 1'], ['false', before, '0 of 1'], ['true', 'approved', '1 of 1']]) {
      await approve.click();
      await expect(approve).toHaveAttribute('aria-pressed', pressed);
      await expect(panel(page)).toContainText(`${count} screen approved`);
      await expect.poll(status).toBe(reads);
    }
    expect((await readAsAgent(request)).componentCount).toBe(components);
  });
}

test('the panel is widened by its edge, stays so after a reload, and leaves the toolbar room', async ({ page, request }) => {
  await page.setViewportSize({ width: 1400, height: 700 });
  await open(page, request);
  await trigger(page).click();
  const width = async () => Math.round((await panel(page).boundingBox()).width);
  const edge = panel(page).getByRole('separator', { name: 'Panel width' });
  const drag = async to => {
    const { x } = await edge.boundingBox();
    await page.mouse.move(x + 3, 400);
    await page.mouse.down();
    await page.mouse.move(to, 400, { steps: 5 });
    await page.mouse.up();
  };
  expect(await width()).toBe(294);
  await drag(900);
  await expect.poll(width).toBe(500);
  await page.reload();
  await trigger(page).click();
  await expect.poll(width).toBe(500);
  await drag(100);
  await expect.poll(width).toBeLessThanOrEqual(602);
  await page.getByRole('button', { name: 'Clear Canvas', exact: true }).click({ trial: true });
  await edge.dblclick();
  await expect.poll(width).toBe(294);
  await edge.press('ArrowLeft');
  await expect.poll(width).toBe(318);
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
    await expect(trigger(page)).toHaveCount(0); // the panel has its own Close
    // Below the docking width the panel lies over the canvas, the toolbar included.
    if (width > 1100) for (const button of toolbar.map(named)) await clickable(button);
  });
}
