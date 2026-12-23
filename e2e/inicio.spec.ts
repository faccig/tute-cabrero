/**
 * Prueba de punta a punta: maneja un navegador de verdad, como lo haría una persona.
 * El mismo esquema sirve para probar cualquier sitio publicado (por ejemplo un
 * staging): alcanza con cambiar `baseURL` en playwright.config.ts.
 */
import { expect, test } from '@playwright/test';

// Cada `test` arranca con una página nueva y limpia (`page`).
test('carga la pantalla de inicio', async ({ page }) => {
  // '/' se completa con la baseURL de la configuración.
  await page.goto('/');
  // Se busca como lo buscaría una persona (un título con ese texto), no por clases CSS.
  // `expect` reintenta solo durante unos segundos, así que no hacen falta esperas fijas.
  await expect(page.getByRole('heading', { name: 'Tute Cabrero' })).toBeVisible();
});
