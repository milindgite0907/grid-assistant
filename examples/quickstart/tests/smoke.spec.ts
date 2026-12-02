import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Name each violation and the elements it hit, so a failure says what to fix.
// Fluent's focus manager inserts hidden, focusable placeholder elements that axe reports as
// aria-hidden-focus. They are part of the library's keyboard handling, so they are excluded.
async function violationsOn(page: Page, disabledRules: string[] = []): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).exclude('[data-tabster-dummy]').disableRules(disabledRules).analyze();
  return violations.map((violation) => `${violation.id}: ${violation.help} -> ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`);
}

test('the page has no detectable accessibility violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('grid', { name: 'Support tickets' })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
});

test('the open Prompt sparks menu has no detectable accessibility violations', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Prompt sparks' }).click();
  await expect(page.getByRole('menuitem', { name: 'Summarize selection' })).toBeVisible();
  // Fluent renders menus in a portal at the end of <body>, outside the page's landmarks. The
  // "region" rule is a page-structure best practice, so it is the only rule turned off here.
  expect(await violationsOn(page, ['region'])).toEqual([]);
});

test('an open summary card has no detectable accessibility violations', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Summary for TCK-1002' }).hover();
  await expect(page.getByText('SLA breached by 14 hours.')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
});

test('hovering Summary shows a row summary without any backend', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('grid', { name: 'Support tickets' })).toBeVisible();
  await page.getByRole('button', { name: 'Summary for TCK-1002' }).hover();
  await expect(page.getByText('TCK-1002 from Fabrikam')).toBeVisible();
  await expect(page.getByText('SLA breached by 14 hours.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a prompt spark submits the grid context the app would send to its assistant', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('checkbox', { name: 'Select TCK-1002', exact: true }).check();
  await page.getByRole('button', { name: 'Prompt sparks' }).click();
  await page.getByRole('menuitem', { name: 'Summarize selection' }).click();
  const request = page.getByLabel('Last prompt request');
  await expect(request).toContainText('"promptId": "summarize-selection"');
  await expect(request).toContainText('"gridId": "tickets"');
  await expect(request).toContainText('"selectedRowCount": 1');
});
