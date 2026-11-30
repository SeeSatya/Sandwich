import type { Page } from '@playwright/test';

export async function selectTheme(page: Page, name: string) {
  await page.getByRole('button', { name: /^Document theme:/ }).click();
  await page.getByRole('option', { name, exact: true }).click();
}
