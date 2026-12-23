import { expect, test } from '@playwright/test';

test('carga la pantalla de inicio', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Tute Cabrero' })).toBeVisible();
});
