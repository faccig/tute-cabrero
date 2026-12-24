/**
 * El tutorial y la invitación de la primera vez.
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

test('el tutorial se puede hacer de punta a punta', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    localStorage.setItem('tute.ajustes', JSON.stringify({ velocidad: 'rapida', sonido: false }));
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Aprender a jugar' }).click();

  // Primero se cuenta el objetivo y cómo se suma.
  await expect(page.getByText('no quedar en el medio')).toBeVisible();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Ver una jugada' }).click();

  const guia = page.getByRole('region', { name: 'Práctica' });
  const tirar = async (nombre: string) => {
    const carta = page.getByRole('button', { name: nombre, exact: true });
    await carta.click();
    await carta.click();
  };

  // Saliendo con el as se pierde, y se puede probar de nuevo.
  await tirar('As de oro');
  await expect(guia).toContainText('Seguís en el medio');
  await guia.getByRole('button', { name: 'Probar de nuevo' }).click();
  await tirar('4 de copa');
  await expect(guia).toContainText('¡Zafaste!');
  await guia.getByRole('button', { name: 'Jugar una mano con Don Cacho' }).click();

  const seguir = guia.getByRole('button', { name: 'Seguir' });
  await seguir.click();
  // Cada `tirar` espera sola a que la carta se pueda tocar.
  await tirar('4 de copa');
  await tirar('2 de oro');
  await expect(guia).toContainText('20 puntos más');
  // El comentario llega con el canto ya hecho.
  await expect(page.getByText('¡Veinte en basto!')).toBeVisible();
  await seguir.click();
  await tirar('3 de basto');
  await tirar('5 de copa');
  await expect(guia).toContainText('Eso es el Cabrero');
  await guia.getByRole('button', { name: 'Jugar en serio' }).click();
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
