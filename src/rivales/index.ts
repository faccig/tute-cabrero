/** Rivales del sistema: solo reciben la `Vista` de su asiento, nunca el `Estado`. */
import type { Jugada, Vista } from '../motor';
import { buscar, sinRepetidas, type Busqueda } from './buscar';

const POR_DEFECTO: Busqueda = { mundos: 300, tiempoMs: 400, azar: Math.random };

/**
 * Elige qué hace el asiento `vista.yo` cuando le toca: cantar o tirar una carta.
 * Después de un canto sigue siendo su turno, así que hay que volver a llamarla.
 */
export function elegirJugada(vista: Vista, opciones: Partial<Busqueda> = {}): Jugada {
  const jugador = vista.yo;
  const tute = vista.cantosPosibles.find((c) => c.canto === 'tute');
  if (tute) return { tipo: 'cantar', jugador, ...tute };

  const jugadas: Jugada[] = [
    ...vista.cantosPosibles.map((c): Jugada => ({ tipo: 'cantar', jugador, ...c })),
    ...sinRepetidas(vista.cartasJugables, vista).map((carta): Jugada => ({ tipo: 'jugar', jugador, carta })),
  ];
  if (jugadas.length === 0) throw new Error(`El asiento ${jugador} no tiene nada para jugar`);
  if (jugadas.length === 1) return jugadas[0]!;
  return buscar(vista, jugadas, { ...POR_DEFECTO, ...opciones });
}
