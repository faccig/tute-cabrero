/** Rivales del sistema: solo reciben la `Vista` de su asiento, nunca el `Estado`. */
import type { Jugada, Vista } from '../motor';

/**
 * Elige qué hace el asiento `vista.yo` cuando le toca: cantar o tirar una carta.
 * Después de un canto sigue siendo su turno, así que hay que volver a llamarla.
 */
export function elegirJugada(vista: Vista): Jugada {
  const jugador = vista.yo;
  const canto = vista.cantosPosibles[0];
  if (canto) return { tipo: 'cantar', jugador, ...canto };
  const carta = vista.cartasJugables[0];
  if (!carta) throw new Error(`El asiento ${jugador} no tiene nada para jugar`);
  return { tipo: 'jugar', jugador, carta };
}
