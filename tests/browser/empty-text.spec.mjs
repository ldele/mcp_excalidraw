// Fork (T-037): a text element with no characters kept a tab from loading the drawing at all.

import { test, expect } from '@playwright/test';

test('a scene with an empty text loads, and a sync keeps the text and records no edit', async ({ page, request }) => {
  const elements = [
    { id: 'cell', type: 'text', x: 20, y: 20, text: 'Cell', fontSize: 20 },
    { id: 'empty', type: 'text', x: 200, y: 20, text: '' },
  ];
  await request.post('/api/elements/sync', { data: { elements: [], allowEmpty: true } });
  const added = await request.post('/api/elements/batch', { data: { elements } });
  expect(added.ok()).toBeTruthy();
  const { rev } = await (await request.get('/api/changes?since=0')).json();

  await page.goto('/');
  const syncButton = page.getByRole('button', { name: 'Sync to Backend', exact: true });
  await expect(syncButton).toBeEnabled();
  await expect(page.getByRole('alert').filter({ hasText: 'Sync is paused' })).toHaveCount(0);
  const completed = page.waitForResponse(r => r.url().endsWith('/api/elements/sync') && r.request().method() === 'POST');
  await syncButton.click();
  expect((await completed).ok()).toBeTruthy();

  const stored = (await (await request.get('/api/elements')).json()).elements;
  expect(stored.map(el => [el.id, el.origin])).toEqual([['cell', 'agent'], ['empty', 'agent']]);
  expect((await (await request.get(`/api/changes?since=${rev}`)).json()).records).toEqual([]);
});
