import { expect, test } from '@playwright/test';

test('hovering Summary shows a row summary without any backend', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('grid', { name: 'Support tickets' })).toBeVisible();
  await page.getByRole('button', { name: 'Summarize TCK-1002' }).hover();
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
