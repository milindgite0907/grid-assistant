import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { ChatResponse } from '../shared/contracts';

const openAssistant = (page: Page) => page.getByRole('button', { name: 'Assistant', exact: true }).click();

// Drives the real Setup drawer rather than seeding storage, so the drawer is covered too.
async function chooseSummaryMode(page: Page, mode: string): Promise<void> {
  await page.getByRole('button', { name: 'Setup', exact: true }).click();
  await page.getByRole('tab', { name: 'Features' }).click();
  await page.getByLabel('How it opens').selectOption(mode);
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await page.getByRole('button', { name: 'Close setup' }).click();
}

test('loads the real grid and captures filtered, selected, and sorted context', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Grid Prompt Lab' })).toBeVisible();
  await expect(page.getByRole('grid', { name: 'Support tickets' })).toBeVisible();
  await expect(page.getByText('Loading grid and prompt library')).not.toBeVisible();
  await page.getByLabel('Search', { exact: true }).fill('Fabrikam');
  await page.getByLabel('Priority', { exact: true }).selectOption('High');
  await page.getByRole('checkbox', { name: 'Select TCK-1002', exact: true }).check();
  await page.getByRole('columnheader', { name: 'Age (days)' }).click();
  await page.getByText('Context inspector', { exact: false }).click();
  const current = page.getByTestId('current-context');
  await expect(current).toContainText('"gridId": "tickets"');
  await expect(current).toContainText('"search": "Fabrikam"');
  await expect(current).toContainText('"priority": "High"');
  await expect(current).toContainText('"TCK-1002"');
  await expect(current).toContainText('"columnId": "ageDays"');
  expect(consoleErrors).toEqual([]);
});

test('caps select-all context at twenty IDs while preserving full selection count', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('checkbox', { name: 'Select all visible tickets', exact: true }).check();
  await page.getByText('Context inspector', { exact: false }).click();
  const context = JSON.parse(await page.getByTestId('current-context').innerText());
  expect(context.selectedRowIds).toHaveLength(20);
  expect(context.selectedRowCount).toBe(30);
  expect(context.selectedRowIdsTruncated).toBe(true);
});

test('the assistant panel is on demand and remembers the user preference', async ({ page }) => {
  const panel = page.getByRole('heading', { name: 'Ask your grid' });
  const toggle = page.getByRole('button', { name: 'Assistant', exact: true });
  await page.goto('/');
  await expect(page.getByRole('grid', { name: 'Support tickets' })).toBeVisible();
  await expect(panel).not.toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(panel).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(panel).toBeVisible();
  await page.getByRole('button', { name: 'Hide', exact: true }).click();
  await expect(panel).not.toBeVisible();
  await page.reload();
  await expect(page.getByRole('grid', { name: 'Support tickets' })).toBeVisible();
  await expect(panel).not.toBeVisible();
});

test('submits a real API request and visibly reports missing provider configuration', async ({ page, request }) => {
  const health = await (await request.get('/api/health')).json();
  test.skip(health.configured, 'This test intentionally checks the unconfigured-provider state.');
  await page.goto('/');
  await openAssistant(page);
  await expect(page.getByText('Your grid is ready. Connect an AI provider to get answers.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Your question', exact: true }).fill('Summarize this view.');
  const response = page.waitForResponse((response) => response.url().endsWith('/api/chat') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Ask assistant', exact: true }).click();
  expect((await response).status()).toBe(503);
  await expect(page.getByRole('alert')).toContainText('Configure');
  await expect(page.getByText('REQUEST FAILED', { exact: true })).toBeVisible();
  await page.getByText('Context inspector', { exact: false }).click();
  const sent = JSON.parse(await page.getByTestId('last-request').innerText());
  expect(sent.promptId).toBe('custom');
  expect(sent.context.gridId).toBe('tickets');
  expect(sent.context).not.toHaveProperty('rows');
});

test('opens the actual prompt gallery and preserves it when submission fails', async ({ page, request }) => {
  const health = await (await request.get('/api/health')).json();
  test.skip(health.configured, 'This test intentionally checks the unconfigured-provider state.');
  await page.goto('/');
  await page.getByRole('button', { name: 'Prompt sparks' }).click();
  await page.getByRole('menuitem', { name: /gallery/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('textbox', { name: 'Search prompts', exact: true }).fill('audience');
  await dialog.getByRole('button', { name: 'Summarize the current ticket view for {Audience}.', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'Send Prompt' })).toBeDisabled();
  await dialog.getByRole('textbox', { name: 'Audience', exact: true }).fill('Support leadership');
  await dialog.getByRole('button', { name: /send|submit/i }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('alert')).toContainText('Configure');
});

test('remains usable at a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Grid Prompt Lab' })).toBeVisible();
  await openAssistant(page);
  await expect(page.getByRole('heading', { name: 'Ask your grid' })).toBeVisible();
  const width = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(width.content).toBeLessThanOrEqual(width.viewport);
});

test('retries with the original context, renders Markdown, and clears the conversation', async ({ page }) => {
  const fixture: ChatResponse = {
    id: 'test-fixture',
    answer: '**Browser test fixture:** one ticket.\n\n- In progress\n\n![Tracking pixel](https://example.test/track.png)\n\n[Unsafe link](javascript:alert%281%29)',
    model: 'test-fixture-not-a-live-provider',
    context: {
      gridId: 'tickets', dataset: 'Support tickets: fixture', recordPlural: 'tickets',
      selectedRowIds: ['TCK-1001'], reportedSelectedCount: 1, selectionTruncated: false,
      filters: { search: 'Contoso', status: 'In progress' }, sorting: [{ columnId: 'slaHoursLeft', direction: 'ascending' }],
      filtered: { rowCount: 3, measures: {}, counts: { status: { 'In progress': 3 } } },
      includedSelection: { rowCount: 1, measures: {}, counts: { status: { 'In progress': 1 } } },
    },
  };
  let attempts = 0;
  await page.route('**/api/chat', async (route) => {
    const sent = route.request().postDataJSON();
    expect(sent.context.gridId).toBe('tickets');
    expect(sent.context.selectedRowIds).toEqual(['TCK-1001']);
    expect(sent.context.filters).toEqual({ search: 'Contoso', status: 'In progress' });
    attempts += 1;
    if (attempts === 1) {
      await route.fulfill({ status: 503, json: { error: { code: 'AI_NOT_CONFIGURED', message: 'Fixture unavailable.' } } });
    } else {
      await route.fulfill({ json: fixture });
    }
  });
  await page.goto('/');
  await openAssistant(page);
  await page.getByLabel('Search', { exact: true }).fill('Contoso');
  await page.getByLabel('Status', { exact: true }).selectOption('In progress');
  await page.getByRole('checkbox', { name: 'Select TCK-1001', exact: true }).check();
  await page.getByRole('textbox', { name: 'Your question', exact: true }).fill('Summarize my selection.');
  await page.getByRole('button', { name: 'Ask assistant', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Fixture unavailable.');
  await page.getByRole('button', { name: 'Reset filters', exact: true }).click();
  await page.getByRole('button', { name: 'Clear selection', exact: true }).click();
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  const conversation = page.getByRole('log', { name: 'Conversation' });
  await expect(conversation.getByRole('listitem')).toHaveText('In progress');
  await expect(conversation.getByText('Browser test fixture:', { exact: true })).toBeVisible();
  await expect(conversation.getByRole('img')).toHaveCount(0);
  await expect(conversation.getByRole('link', { name: 'Unsafe link' })).toHaveCount(0);
  expect(attempts).toBe(2);
  await page.getByText('Context inspector', { exact: false }).click();
  const sent = JSON.parse(await page.getByTestId('last-request').innerText());
  expect(sent.context.filters.status).toBe('In progress');
  expect(sent.context.selectedRowIds).toEqual(['TCK-1001']);
  const current = JSON.parse(await page.getByTestId('current-context').innerText());
  expect(current.selectedRowCount).toBe(0);
  expect(current.filters).toEqual({});
  await page.getByRole('button', { name: 'Clear conversation', exact: true }).click();
  await expect(conversation.getByText('Start with your grid')).toBeVisible();
  await expect(page.getByTestId('last-request')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeDisabled();
});

test('submitting a prompt spark opens the assistant panel to show the answer', async ({ page }) => {
  await page.route('**/api/chat', async (route) => {
    const sent = route.request().postDataJSON();
    await route.fulfill({
      json: {
        id: 'test-fixture', answer: 'Browser test fixture: opened from a spark.', model: 'test-fixture-not-a-live-provider',
        context: {
          gridId: 'tickets', dataset: 'fixture', recordPlural: 'tickets', filters: {}, sorting: sent.context.sorting ?? [],
          selectedRowIds: [], reportedSelectedCount: 0, selectionTruncated: false,
          filtered: { rowCount: 30, measures: {}, counts: {} }, includedSelection: { rowCount: 0, measures: {}, counts: {} },
        },
      },
    });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Ask your grid' })).not.toBeVisible();
  await page.getByRole('button', { name: 'Prompt sparks' }).click();
  await page.getByRole('menuitem', { name: 'What needs attention?' }).click();
  await expect(page.getByRole('heading', { name: 'Ask your grid' })).toBeVisible();
  await expect(page.getByText('Browser test fixture: opened from a spark.')).toBeVisible();
});

test('the same assistant works on a differently shaped grid', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Priority', { exact: true })).toBeVisible();
  await page.getByLabel('Dataset', { exact: true }).selectOption('orders');
  await expect(page.getByRole('grid', { name: 'Sales orders' })).toBeVisible();
  await expect(page.getByLabel('Region', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Priority', { exact: true })).toHaveCount(0);
  await page.getByLabel('Search', { exact: true }).fill('order-001');
  await page.getByRole('checkbox', { name: 'Select order-001', exact: true }).check();
  await page.getByText('Context inspector', { exact: false }).click();
  const context = JSON.parse(await page.getByTestId('current-context').innerText());
  expect(context.gridId).toBe('orders');
  expect(context.selectedRowIds).toEqual(['order-001']);
});

test('opens a row summary from the grid, then refreshes and reports provider errors', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/summary', async (route) => {
    calls += 1;
    expect(route.request().postDataJSON()).toEqual({ gridId: 'tickets', rowId: 'TCK-1001' });
    if (calls === 2) {
      await route.fulfill({ status: 502, json: { error: { code: 'PROVIDER_REJECTED', message: 'Browser fixture: provider rejected the request.' } } });
      return;
    }
    await route.fulfill({
      json: {
        id: `test-fixture-${calls}`, rowId: 'TCK-1001', model: 'test-fixture-not-a-live-provider',
        summary: 'Browser test fixture summary for TCK-1001.', highlights: ['Fixture highlight'],
      },
    });
  });
  await page.goto('/');
  await page.getByLabel('Search', { exact: true }).fill('TCK-1001');
  await chooseSummaryMode(page, 'dialog');
  await page.getByRole('button', { name: 'Summary for TCK-1001', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Browser test fixture summary for TCK-1001.')).toBeVisible();
  await expect(dialog.getByText('Fixture highlight')).toBeVisible();
  await dialog.getByRole('button', { name: 'Refresh' }).click();
  await expect(dialog.getByRole('alert')).toContainText('provider rejected');
  await dialog.getByRole('button', { name: 'Refresh' }).click();
  await expect(dialog.getByTestId('row-summary')).toBeVisible();
  await dialog.getByRole('button', { name: 'Good summary' }).click();
  await expect(dialog.getByRole('button', { name: 'Good summary' })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Close', exact: true }).last().click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('0 selected across all filters')).toBeVisible();
});

test('hovering the row summary action opens a card, caches it, and keeps it open on click', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/summary', async (route) => {
    calls += 1;
    await route.fulfill({
      json: {
        id: `hover-fixture-${calls}`, rowId: 'TCK-1001', model: 'test-fixture-not-a-live-provider',
        summary: `Hover fixture summary ${calls}.`, highlights: ['Fixture highlight'],
      },
    });
  });
  await page.goto('/');
  await page.getByLabel('Search', { exact: true }).fill('TCK-1001');
  const trigger = page.getByRole('button', { name: 'Summary for TCK-1001', exact: true });
  await trigger.hover();
  const card = page.getByRole('dialog', { name: /Summary:/ });
  await expect(card.getByText('Hover fixture summary 1.')).toBeVisible();
  await trigger.click();
  await expect(card.getByText('Hover fixture summary 1.')).toBeVisible();
  await expect(page.getByText('0 selected across all filters')).toBeVisible();
  await page.mouse.move(5, 5);
  await expect(card).not.toBeVisible();
  await trigger.hover();
  await expect(card.getByText('Hover fixture summary 1.')).toBeVisible();
  expect(calls).toBe(1);
  await card.getByRole('button', { name: 'Refresh' }).click();
  await expect(card.getByText('Hover fixture summary 2.')).toBeVisible();
  expect(calls).toBe(2);
});

test('the click card opens only on click and Escape closes it', async ({ page }) => {
  await page.route('**/api/summary', (route) => route.fulfill({
    json: { id: 'click-fixture', rowId: 'TCK-1001', model: 'test-fixture', summary: 'Click fixture summary.', highlights: [] },
  }));
  await page.goto('/');
  await page.getByLabel('Search', { exact: true }).fill('TCK-1001');
  await chooseSummaryMode(page, 'click');
  const trigger = page.getByRole('button', { name: 'Summary for TCK-1001', exact: true });
  await trigger.hover();
  await page.waitForTimeout(800);
  await expect(page.getByText('Click fixture summary.')).not.toBeVisible();
  await trigger.click();
  await expect(page.getByText('Click fixture summary.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Click fixture summary.')).not.toBeVisible();
});

test('setup: connect the offline demo from the UI, inspect the JSON, then disconnect', async ({ page }) => {
  try {
    await page.goto('/');
    await expect(page.getByText('Provider setup needed')).toBeVisible();
    await page.getByRole('button', { name: 'Connect a model', exact: true }).click();
    const drawer = page.getByRole('dialog', { name: 'Setup' });
    await expect(drawer.getByTestId('connection-status')).toContainText('Not connected');
    await drawer.getByLabel('Provider').selectOption('demo');
    await expect(drawer.getByTestId('env-snippet')).toHaveText('AI_PROVIDER=demo');
    await drawer.getByRole('button', { name: 'Use demo' }).click();
    await expect(drawer.getByRole('status').filter({ hasText: 'Connected. The model answered' })).toBeVisible();
    await expect(drawer.getByTestId('connection-status')).toContainText('entered here');
    await expect(page.getByText('Provider configured')).toBeVisible();
    await expect(page.getByTestId('tour-connect')).toHaveClass(/done/);

    await drawer.getByRole('tab', { name: 'JSON' }).click();
    await expect(drawer.getByTestId('json-request')).toContainText('"gridId": "tickets"');
    await expect(drawer.getByTestId('json-prompt')).toContainText('row-summary');
    await drawer.getByRole('button', { name: 'Send to the model' }).click();
    await expect(drawer.getByTestId('json-response')).toContainText('"highlights"');
    await expect(page.getByTestId('tour-code')).toHaveClass(/done/);

    await drawer.getByRole('tab', { name: 'Connection' }).click();
    await drawer.getByRole('button', { name: 'Disconnect' }).click();
    await expect(page.getByText('Provider setup needed')).toBeVisible();
  } finally {
    await page.request.delete('/api/connection');
  }
});

test('setup: a rejected connection explains itself and keeps the form usable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Connect a model', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Setup' });
  await drawer.getByLabel('Provider').selectOption('openai');
  await drawer.getByLabel('Model', { exact: true }).fill('some-model');
  await drawer.getByLabel('Authentication').selectOption('none');
  await drawer.getByLabel('Base URL').fill('http://example.com/v1');
  await drawer.getByRole('button', { name: 'Test and connect' }).click();
  await expect(drawer.getByRole('alert')).toContainText('HTTPS');
  await expect(page.getByText('Provider setup needed')).toBeVisible();
});

test('features: cancel keeps applied settings and save updates the grid, code, and stored preferences', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search', { exact: true }).fill('TCK-1001');
  await expect(page.getByRole('button', { name: 'Summary for TCK-1001', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Prompt sparks' })).toBeVisible();
  await openAssistant(page);
  await page.getByRole('button', { name: 'Assistant settings', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Setup' });
  const featuresTab = drawer.getByRole('tab', { name: 'Features' });
  await expect(featuresTab).toHaveAttribute('aria-selected', 'true');
  const save = drawer.getByRole('button', { name: 'Save changes', exact: true });

  await drawer.getByLabel('Row summaries').uncheck();
  await expect(page.getByRole('button', { name: 'Summary for TCK-1001', exact: true })).toBeVisible();
  await drawer.getByRole('tab', { name: 'Code' }).click();
  await expect(drawer.getByTestId('component-snippet')).toContainText('RowSummary');
  await featuresTab.click();
  await expect(drawer.getByLabel('Row summaries')).not.toBeChecked();
  await drawer.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(drawer.getByLabel('Row summaries')).toBeChecked();
  await expect(save).toBeDisabled();

  await drawer.getByLabel('Row summaries').uncheck();
  await save.click();
  await expect(page.getByRole('button', { name: 'Summary for TCK-1001', exact: true })).toHaveCount(0);
  await drawer.getByRole('tab', { name: 'Code' }).click();
  await expect(drawer.getByTestId('component-snippet')).not.toContainText('RowSummary');
  await expect(drawer.getByTestId('component-snippet')).toContainText('PromptSparksMenu');

  await drawer.getByRole('tab', { name: 'Features' }).click();
  await drawer.getByLabel('Assistant panel').uncheck();
  await expect(drawer.getByLabel('Prompt sparks')).toBeDisabled();
  await drawer.getByLabel('Context inspector').uncheck();
  await save.click();
  await expect(page.getByRole('button', { name: 'Prompt sparks' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Assistant', exact: true })).toHaveCount(0);
  await expect(page.getByText('IDs + summaries, never raw rows')).toHaveCount(0);
  await drawer.getByRole('tab', { name: 'Code' }).click();
  await expect(drawer.getByTestId('component-snippet')).toContainText('Every feature is off');

  // The choice survives a reload, and a preset restores a working subset.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Prompt sparks' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Setup', exact: true }).click();
  await page.getByRole('tab', { name: 'Features' }).click();
  await page.getByRole('button', { name: 'Row summaries only' }).click();
  await save.click();
  await expect(page.getByRole('button', { name: /^Summary for / }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Prompt sparks' })).toHaveCount(0);
});

test('the guided tour lists every step and marks the ones you have done', async ({ page }) => {
  await page.route('**/api/summary', (route) => route.fulfill({
    json: { id: 'tour', rowId: 'TCK-1001', model: 'test-fixture', summary: 'Tour fixture summary.', highlights: [] },
  }));
  await page.goto('/');
  await expect(page.getByText('Guided tour')).toBeVisible();
  for (const id of ['connect', 'summary', 'prompt', 'ask', 'inspector', 'features', 'code']) {
    await expect(page.getByTestId(`tour-${id}`)).toBeVisible();
  }
  await expect(page.getByTestId('tour-summary')).not.toHaveClass(/done/);
  await page.getByLabel('Search', { exact: true }).fill('TCK-1001');
  await page.getByRole('button', { name: 'Summary for TCK-1001', exact: true }).hover();
  await expect(page.getByText('Tour fixture summary.')).toBeVisible();
  await expect(page.getByTestId('tour-summary')).toHaveClass(/done/);
});
