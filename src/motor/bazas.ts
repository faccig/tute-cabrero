import { fuerza, paloDe, type Carta, type Palo } from './cartas';
import type { JugadaEnMesa } from './tipos';

/** ¿`a` le gana a `b`, que iba ganando la baza? */
function supera(a: Carta, b: Carta, triunfo: Palo): boolean {
  if (paloDe(a) === paloDe(b)) return fuerza(a) > fuerza(b);
  return paloDe(a) === triunfo;
}

export function jugadaGanadora(mesa: readonly JugadaEnMesa[], triunfo: Palo): JugadaEnMesa {
  return mesa.reduce((mejor, j) => (supera(j.carta, mejor.carta, triunfo) ? j : mejor));
}

/** Cartas de `mano` que se pueden tirar sobre `mesa`. */
export function cartasJugables(
  mano: readonly Carta[],
  mesa: readonly JugadaEnMesa[],
  triunfo: Palo,
): Carta[] {
  const salida = mesa[0];
  if (!salida) return [...mano];

  const ganando = jugadaGanadora(mesa, triunfo).carta;
  const mata = (c: Carta) => supera(c, ganando, triunfo);

  const delPalo = mano.filter((c) => paloDe(c) === paloDe(salida.carta));
  if (delPalo.length > 0) {
    const matan = delPalo.filter(mata);
    return matan.length > 0 ? matan : delPalo;
  }

  const triunfosQueMatan = mano.filter((c) => paloDe(c) === triunfo && mata(c));
  return triunfosQueMatan.length > 0 ? triunfosQueMatan : [...mano];
}
