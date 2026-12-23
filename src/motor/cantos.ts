import { carta, PALOS, type Carta, type Palo } from './cartas';
import type { Canto, OpcionDeCanto } from './tipos';

/** Cantos que permiten las cartas en la mano, sin repetir los ya cantados. */
export function cantosDisponibles(
  mano: readonly Carta[],
  triunfo: Palo,
  yaCantados: readonly Canto[],
): OpcionDeCanto[] {
  const opciones: OpcionDeCanto[] = [];
  for (const palo of PALOS) {
    const cantado = yaCantados.some((c) => c.canto !== 'tute' && c.palo === palo);
    if (!cantado && mano.includes(carta(palo, 12)) && mano.includes(carta(palo, 11))) {
      opciones.push({ canto: palo === triunfo ? 'cuarenta' : 'veinte', palo });
    }
  }
  if (PALOS.every((p) => mano.includes(carta(p, 12)))) opciones.push({ canto: 'tute', de: 'reyes' });
  if (PALOS.every((p) => mano.includes(carta(p, 11)))) opciones.push({ canto: 'tute', de: 'caballos' });
  return opciones;
}

export const puntosDeCanto = (c: Canto): number =>
  c.canto === 'cuarenta' ? 40 : c.canto === 'veinte' ? 20 : 0;
