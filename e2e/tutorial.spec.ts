/**
 * La práctica guiada y la invitación de la primera vez.
 *
 * Cada prueba arranca con un navegador limpio, así que para la aplicación es
 * siempre "la primera vez", salvo que la prueba toque algo que quede guardado.
 */
import { expect, test } from '@playwright/test';

test('la invitación aparece solo la primera vez y no tapa el juego', async ({ page }) => {
  await page.goto('/');
  const invitacion = page.getByRole('complementary', { name: 'Primera vez' });
  await expect(invitacion).toBeVisible();
  // `exact` evita que "Jugar" también encuentre "Ya sé jugar".
  await expect(page.getByRole('button', { name: 'Jugar', exact: true })).toBeVisible();

  await invitacion.getByRole('button', { name: 'Ya sé jugar' }).click();
  await expect(invitacion).toHaveCount(0);
  await page.reload();
  // Primero se espera algo que sí tiene que estar: si no, "no está" pasaría con la página en blanco.
  await expect(page.getByRole('heading', { name: 'Tute Cabrero' })).toBeVisible();
  await expect(invitacion).toHaveCount(0);
});

test('la práctica se puede hacer de punta a punta', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enseñame' }).click();

  const guia = page.getByRole('region', { name: 'Práctica' });
  const carta = (nombre: string) => page.getByRole('button', { name: nombre, exact: true });
  // La primera vez que se toca, la carta se levanta; la segunda, se juega.
  const tirar = async (nombre: string) => {
    await carta(nombre).click();
    await carta(nombre).click();
  };
  const siguiente = () => guia.getByRole('button', { name: 'Siguiente' }).click();

  await tirar('As de copa');
  await expect(guia).toContainText('Ganaste la baza');
  await siguiente();

  // Una carta apagada no se juega, pero explica por qué. `force` hace el toque
  // aunque Playwright vea que está deshabilitada.
  await carta('4 de copa').click({ force: true });
  await expect(page.getByText('Tenés que matar')).toBeVisible();
  await carta('As de basto').click({ force: true });
  await expect(page.getByText('Tenés que seguir a copa.')).toBeVisible();
  await tirar('Rey de copa');
  await siguiente();

  await tirar('4 de oro');
  await siguiente();

  await page.getByRole('button', { name: 'Cantar las cuarenta en oro' }).click();
  await siguiente();

  await page.getByRole('button', { name: 'Tito', exact: true }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Vos, Tito y Chela' }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Jugar de verdad' }).click();
  await expect(page.getByRole('heading', { name: 'Nuevo partido' })).toBeVisible();
});

test('la ayuda de la mesa abre el reglamento', async ({ page }) => {
  await page.goto('/?semilla=7');
  await page.getByRole('button', { name: 'Jugar', exact: true }).click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Ayuda' }).click();
  await page.getByRole('button', { name: 'Ver reglas completas' }).click();
  await expect(page.getByRole('heading', { name: 'Quién pierde la mano' })).toBeAttached();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
