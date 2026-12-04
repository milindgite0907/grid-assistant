import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const stepIds = [
  'start',
  'install',
  'context',
  'row-summary',
  'answers',
  'sparks',
  'gallery',
  'connect',
  'translate',
  'hosts',
  'build',
];

// Popups fade in and axe reads a half-faded one as low contrast, so reduce motion and let any
// animation finish first. Fluent's hidden focus-management placeholders are excluded, as in the quickstart.
test.use({
  contextOptions: { reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] },
});

async function violationsOn(page: Page, disabledRules: string[] = []): Promise<string[]> {
  await page.evaluate(() =>
    Promise.race([
      Promise.allSettled(document.getAnimations().map((animation) => animation.finished)),
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ]),
  );
  const { violations } = await new AxeBuilder({ page })
    .exclude('[data-tabster-dummy]')
    .disableRules(disabledRules)
    .analyze();
  return violations.map(
    (violation) =>
      `${violation.id}: ${violation.help} -> ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`,
  );
}

const codeBlock = (page: Page, name: string) => page.getByRole('group', { name });

test('lists every step and walks through them with Next and Back', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Guide steps' });
  await expect(nav.getByRole('link')).toHaveCount(stepIds.length);
  await expect(page.getByRole('heading', { level: 2, name: 'Start here' })).toBeFocused();
  await page.getByRole('button', { name: /^Next: / }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Install and set up' })).toBeFocused();
  await expect(page).toHaveTitle(/Install and set up/);
  await page.getByRole('button', { name: /^Back: / }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Start here' })).toBeVisible();
  await page.goto('/#/build');
  await expect(page.getByText('Step 11 of 11')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Next: / })).toHaveCount(0);
});

test('every step has no detectable accessibility violations', async ({ page }) => {
  for (const id of stepIds) {
    await page.goto(`/#/${id}`);
    await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
    // Menus portal to the end of <body>, outside any landmark, so only that page-structure rule is relaxed.
    expect(await violationsOn(page), `step ${id}`).toEqual([]);
  }
});

test('the context step shows the live grid context', async ({ page }) => {
  await page.goto('/#/context');
  const json = page.getByTestId('context-json');
  await expect(json).toContainText('"selectedRowCount": 0');
  await page.getByRole('checkbox', { name: 'Select TCK-1002', exact: true }).check();
  await page.getByLabel('Priority', { exact: true }).selectOption('High');
  await page.getByRole('columnheader', { name: 'SLA hours left' }).click();
  await expect(json).toContainText('"selectedRowIds": [\n    "TCK-1002"\n  ]');
  await expect(json).toContainText('"priority": "High"');
  await expect(json).toContainText('"columnId": "hoursLeft"');
});

test('row summary opens on hover, is remembered, and has no accessibility violations while open', async ({ page }) => {
  await page.goto('/#/row-summary');
  const trigger = page.getByRole('button', { name: 'Summary for Ticket TCK-1002' });
  await trigger.hover();
  await expect(page.getByText('SLA breached by 14 hours.')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await page.mouse.move(2, 2);
  await expect(page.getByText('SLA breached by 14 hours.')).not.toBeVisible();
  // The stand-in takes 450 ms. Once the card is open, a summary that is already there came from the cache.
  await trigger.hover();
  await expect(page.getByRole('dialog', { name: 'Summary: Ticket TCK-1002' })).toBeVisible();
  await expect(page.getByText('SLA breached by 14 hours.')).toBeVisible({ timeout: 300 });
});

test('the question box answers using the grid context', async ({ page }) => {
  await page.goto('/#/answers');
  await page.getByRole('checkbox', { name: 'Select TCK-1002', exact: true }).check();
  await page.getByRole('textbox', { name: 'Your question' }).fill('What is breached?');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(page.getByText('Your selection has 1, 1 breached.')).toBeVisible();
  await expect(page.getByText('What is breached?')).toBeVisible();
});

test('prompt sparks send the selection, and the answer appears', async ({ page }) => {
  await page.goto('/#/sparks');
  await page.getByRole('checkbox', { name: 'Select TCK-1004', exact: true }).check();
  await page.getByRole('button', { name: 'Prompt sparks' }).click();
  expect(await violationsOn(page, ['region'])).toEqual([]);
  await page.getByRole('menuitem', { name: 'Summarize selection' }).click();
  const answers = page.getByRole('region', { name: 'Assistant answers' });
  await expect(answers.getByText('Summarize the selected rows.')).toBeVisible();
  await expect(answers.getByText('Your selection has 1, 1 breached.')).toBeVisible();
});

test('the gallery asks for input first, then sends it', async ({ page }) => {
  await page.goto('/#/gallery');
  await page.getByRole('button', { name: 'Prompt gallery' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Search prompts' }).fill('audience');
  await dialog.getByRole('button', { name: 'Summarize the current view for {Audience}.' }).click();
  await expect(dialog.getByRole('button', { name: 'Send Prompt' })).toBeDisabled();
  await dialog.getByRole('textbox', { name: 'Audience' }).fill('Support leadership');
  await dialog.getByRole('button', { name: 'Send Prompt' }).click();
  await expect(page.getByText('Parameters received: Support leadership.')).toBeVisible();
});

test('the connect step shows the real JSON the backend would receive and return', async ({ page }) => {
  await page.goto('/#/connect');
  await page.getByRole('button', { name: 'Summary for Ticket TCK-1004' }).hover();
  // The same text also appears in the JSON below, so look inside the card.
  await expect(page.getByRole('dialog').getByText('SLA breached by 5 hours.')).toBeVisible();
  await expect(page.getByTestId('traffic-summary-request')).toContainText('"rowId": "TCK-1004"');
  await expect(page.getByTestId('traffic-summary-response')).toContainText('"highlights"');
  await page.getByRole('textbox', { name: 'Your question' }).fill('Anything urgent?');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(page.getByTestId('traffic-chat-request')).toContainText('"promptId": "custom"');
  await expect(page.getByTestId('traffic-chat-response')).toContainText('"answer"');
});

test('translation switches the text of the card, menu, and gallery', async ({ page }) => {
  await page.goto('/#/translate');
  await page.getByRole('button', { name: 'Summary for Ticket TCK-1001' }).hover();
  await expect(page.getByRole('button', { name: 'Copier' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Actualiser' })).toBeVisible();
  await page.mouse.move(2, 2);
  await page.getByRole('switch').uncheck();
  await page.getByRole('button', { name: 'Summary for Ticket TCK-1001' }).hover();
  await expect(page.getByRole('button', { name: 'Copy' }).last()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copier' })).toHaveCount(0);
});

test('Copy puts exactly the code on screen on the clipboard', async ({ page }) => {
  await page.goto('/#/row-summary');
  const block = codeBlock(page, 'Row summary code');
  const shown = (await block.getByLabel('RowSummaryButton.tsx source').innerText()).trim();
  await block.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(block.getByRole('status')).toHaveText('Copied RowSummaryButton.tsx.');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard.trim()).toBe(shown);
  expect(clipboard).toContain('RowSummaryHoverCard');
  expect(clipboard).toContain("aria-label={`Summary for ${title}`}");
});

test('the code shown for a step with several files can be copied one file or all at once', async ({ page }) => {
  await page.goto('/#/answers');
  const block = codeBlock(page, 'Answers and a question box code');
  await block.getByRole('tab', { name: 'AskPanel.tsx' }).click();
  await block.getByRole('button', { name: 'Copy all files' }).click();
  await expect(block.getByRole('status')).toHaveText('Copied all 2 files.');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('// ===== useAssistant.ts =====');
  expect(clipboard).toContain('// ===== AskPanel.tsx =====');
});

test('the host step covers each host and is honest that it is untested there', async ({ page }) => {
  await page.goto('/#/hosts');
  await expect(page.getByRole('note')).toContainText('We have not run this package inside a PCF');
  await page.getByRole('tab', { name: 'PCF code component' }).click();
  await expect(page.getByText('React 16.14.0')).toBeVisible();
  await expect(page.getByText('control-type="standard"').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Power Pages (code site)' }).click();
  await expect(page.getByText('pac pages upload-code-site').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Power Apps code apps' }).click();
  await expect(page.getByText('npx degit microsoft/PowerAppsCodeApps/templates/vite').first()).toBeVisible();
});

test('the builder produces exactly the files for the chosen features, and previews them', async ({ page }) => {
  await page.goto('/#/build');
  const files = codeBlock(page, 'Generated files');
  await page.getByRole('button', { name: 'Just row summaries' }).click();
  // Fluent tabs repeat their text for layout, so check the tabs by their accessible names.
  await expect(files.getByRole('tab')).toHaveCount(3);
  for (const name of ['AssistantGrid.tsx', 'RowSummaryButton.tsx', 'ai.ts']) {
    await expect(files.getByRole('tab', { name, exact: true })).toBeVisible();
  }
  const preview = page.getByTestId('build-preview');
  await expect(preview.getByRole('button', { name: 'Summary for Ticket TCK-1001' })).toBeVisible();
  await expect(preview.getByRole('button', { name: 'Prompt sparks' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Prompts only' }).click();
  await expect(files.getByRole('tab', { name: 'GridPromptSparks.tsx' })).toBeVisible();
  await expect(files.getByRole('tab', { name: 'PromptGalleryButton.tsx' })).toBeVisible();
  await expect(files.getByRole('tab', { name: 'RowSummaryButton.tsx' })).toHaveCount(0);
  await expect(preview.getByRole('button', { name: 'Prompt sparks' })).toBeVisible();
  await expect(preview.getByRole('button', { name: /^Summary for / })).toHaveCount(0);

  await page.getByRole('button', { name: 'Everything' }).click();
  await expect(files.getByRole('tab')).toHaveCount(8);
  await files.getByRole('button', { name: 'Copy all files' }).click();
  await expect(files.getByRole('status')).toHaveText('Copied all 8 files.');
});

test('the builder explains what to do when nothing is chosen', async ({ page }) => {
  await page.goto('/#/build');
  await page.getByRole('checkbox', { name: /^Row summary/ }).uncheck();
  await expect(page.getByRole('status').filter({ hasText: 'Pick at least one' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Generated files' })).toHaveCount(0);
});

test('the install step checks the React version and offers the setup code', async ({ page }) => {
  await page.goto('/#/install');
  await expect(page.getByText('That meets the minimum (18.3.1).')).toBeVisible();
  await expect(codeBlock(page, 'Install and set up code').getByLabel('terminal source')).toContainText(
    'npm pack --workspace=@fluentui-contrib/react-prompts',
  );
});

test('remains usable on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const id of ['start', 'row-summary', 'build']) {
    await page.goto(`/#/${id}`);
    await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
    const width = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }));
    expect(width.content, `step ${id}`).toBeLessThanOrEqual(width.viewport);
  }
});
