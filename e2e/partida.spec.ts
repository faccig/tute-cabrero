/**
 * Pruebas de un partido, explicadas para quien nunca usó Playwright.
 *
 * La idea central: la prueba hace lo que haría una persona (mirar la pantalla y
 * tocar) y comprueba lo que esa persona vería. No mira el código por dentro, así
 * que todo esto sirve igual contra un sitio publicado, por ejemplo un staging.
 *
 * Tres piezas se repiten:
 *  - "locator": cómo encontrar algo. `getByRole('button', { name: 'Jugar' })` es
 *    "el botón que dice Jugar". Todavía no busca nada: busca cuando se usa.
 *  - "acción": `click()`. Espera sola a que el elemento esté visible y habilitado.
 *  - "expect": la comprobación. Reintenta unos segundos hasta que se cumpla.
 *
 * Para mirar cómo corren: `npx playwright test --ui`
 * Para que el navegador se vea: `npx playwright test --headed`
 * Para grabar tus clics y que escriba el código por vos:
 * `npx playwright codegen https://tu-sitio-de-staging`
 */
import { expect, test, type Page } from '@playwright/test';
import { crearPartido } from '../src/motor';

/** Los pasos que varias pruebas comparten se escriben una vez, como funciones. */
async function empezarPartido(page: Page, jugadores: 3 | 4 | 5) {
  // `semilla` es un truco de ESTE juego para que salgan siempre las mismas cartas.
  // En otro sistema, el equivalente es preparar datos conocidos antes de probar.
  await page.goto('/?semilla=7');
  await page.getByRole('button', { name: 'Jugar', exact: true }).click();
  await page.getByRole('radio', { name: String(jugadores) }).first().check();
  await page.getByRole('button', { name: 'Empezar' }).click();
  // De a tres, al repartir se muestra el cambio de cartas y hay que cerrarlo.
  if (jugadores === 3) {
    await page.getByRole('dialog', { name: 'Cambio de cartas' }).getByRole('button', { name: 'Seguir' }).click();
  }
}

/** Las cartas que se pueden tocar ahora. Primero se ubica la zona, después lo de adentro. */
const cartasJugables = (page: Page) =>
  page.getByRole('group', { name: 'Tus cartas' }).getByRole('button', { disabled: false });

test.beforeEach(async ({ page }) => {
  // Se ejecuta antes de cada prueba. Acá deja guardados los ajustes (velocidad
  // rápida y sin sonido) antes de que cargue la página, para no perder tiempo.
  await page.addInitScript(() => {
    localStorage.setItem('tute.ajustes', JSON.stringify({ velocidad: 'rapida', sonido: false }));
  });
});

// Un `for` alrededor de `test` genera una prueba por cada caso.
for (const jugadores of [3, 4, 5] as const) {
  test(`de ${jugadores}: se reparte y se ven los rivales`, async ({ page }) => {
    await empezarPartido(page, jugadores);

    // `toHaveCount` comprueba cuántos elementos coinciden.
    const rivalesYYo = page.getByRole('region', { name: /^Jugador / });
    await expect(rivalesYYo).toHaveCount(jugadores);
    const cartas = page.getByRole('group', { name: 'Tus cartas' }).getByRole('button');
    // Según quién sale, algún rival puede haber tirado ya; las tuyas siguen todas.
    await expect(cartas).toHaveCount({ 3: 13, 4: 10, 5: 8 }[jugadores]);
  });
}

test('al llevarse una baza aparece el cartel y el pilón', async ({ page }) => {
  await empezarPartido(page, 4);
  // Todavía nadie levantó nada: no tiene que haber ningún pilón.
  const pilones = page.getByRole('img', { name: /levantadas?$/ });
  await expect(pilones).toHaveCount(0);

  await expect(page.getByText('Te toca')).toBeVisible();
  await cartasJugables(page).first().click();
  await cartasJugables(page).first().click();

  // El cartel dura un par de segundos; `expect` lo atrapa mientras está.
  await expect(page.getByText(/Se la lleva|Te llevás la baza/)).toBeVisible();
  await expect(pilones.first()).toBeVisible();
});

test('el primer toque levanta la carta y el segundo la juega', async ({ page }) => {
  await empezarPartido(page, 4);
  const todas = page.getByRole('group', { name: 'Tus cartas' }).getByRole('button');

  // `toBeVisible` espera: acá, a que los rivales jueguen y llegue tu turno.
  await expect(page.getByText('Te toca')).toBeVisible();
  const carta = cartasJugables(page).first();
  // Guardamos su nombre ("As de oro") para volver a buscarla después.
  const nombre = (await carta.getAttribute('aria-label'))!;

  await carta.click();
  await expect(carta).toHaveAttribute('aria-pressed', 'true');
  await expect(todas).toHaveCount(10);

  await carta.click();
  await expect(todas).toHaveCount(9);
  await expect(page.getByRole('button', { name: nombre, exact: true })).toHaveCount(0);
});

test('el cartel de tu canto se lee y no se sale de la pantalla', async ({ page }) => {
  // Para probar algo que depende de las cartas, conviene preparar la situación en
  // vez de jugar hasta que aparezca. Acá se arma un partido donde ya ganaste una
  // baza y tenés rey y caballo de copa, y se deja guardado como si fuera tuyo.
  const partido = crearPartido({ jugadores: 5, derrotas: 4 }, 7);
  const manos = partido.mano.cartas;
  for (const [i, buscada] of (['copa-12', 'copa-11'] as const).entries()) {
    const otro = manos.find((m) => m.includes(buscada))!;
    [otro[otro.indexOf(buscada)], manos[0]![i]] = [manos[0]![i]!, buscada];
  }
  partido.turno = 0;
  partido.mano.puedeCantar = true;
  await page.addInitScript((p) => localStorage.setItem('tute.partido', p), JSON.stringify(partido));

  await page.goto('/');
  await page.getByRole('button', { name: 'Continuar partido' }).click();
  await page.getByRole('button', { name: 'Cantar veinte en copa' }).click();

  const cartel = page.getByText('¡Veinte en copa!');
  await expect(cartel).toBeVisible();
  // `toHaveCSS` mira el estilo final; `toBeInViewport`, que esté dentro de la pantalla.
  await expect(cartel).toHaveCSS('color', 'rgb(44, 29, 16)');
  await expect(cartel).toBeInViewport({ ratio: 1 });
});

test('al recargar la página, el partido sigue donde estaba', async ({ page }) => {
  await empezarPartido(page, 4);
  await expect(page.getByText('Te toca')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Continuar partido' }).click();
  await expect(page.getByText('Te toca')).toBeVisible();
});

test('se puede jugar una mano entera hasta el resumen', async ({ page }) => {
  // Esta es larga: se le da más tiempo que los 30 segundos habituales.
  test.setTimeout(90_000);
  await empezarPartido(page, 5);
  const resumen = page.getByRole('dialog', { name: 'Fin de la mano' });
  const fin = page.getByRole('dialog', { name: 'Fin del partido' });
  const cantar = page.getByRole('button', { name: /^Cantar / });
  const carta = cartasJugables(page).first();

  // Mientras no aparezca el resumen, juega la primera carta que se pueda.
  // `.or()` espera a que ocurra cualquiera de las dos cosas.
  while (true) {
    await expect(carta.or(resumen).or(fin)).toBeVisible();
    if ((await resumen.or(fin).count()) > 0) break;
    if ((await cantar.count()) > 0) await cantar.first().click();
    else {
      await carta.click();
      await carta.click();
    }
  }

  await expect(resumen.or(fin)).toContainText(/Pierde|Perdiste/);
  // Cada fila explica por qué esa persona se salvó o perdió.
  await expect(resumen.or(fin).getByRole('rowheader').first()).toContainText(
    /ganaste|ganó|medio|cont|cuenta|puntos|empate|capote|bazas|tute/,
  );
});
