/**
 * En línea la jugada la decide el servidor, y la respuesta tarda un instante. Para que
 * la carta salga de la mano apenas la tocás, mientras tanto se muestra así.
 */
import type { Carta, Vista } from '../motor';

export function conCartaTirada(vista: Vista, carta: Carta): Vista {
  const { mano, yo } = vista;
  return {
    ...vista,
    turno: null,
    cartasJugables: [],
    cantosPosibles: [],
    mano: {
      ...mano,
      misCartas: mano.misCartas.filter((c) => c !== carta),
      cantidadCartas: mano.cantidadCartas.map((n, i) => (i === yo ? n - 1 : n)),
      mesa: [...mano.mesa, { jugador: yo, carta }],
    },
  };
}
