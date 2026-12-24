import { describe, expect, it } from 'vitest';
import { aplicar, cartasLegales, type Carta, type Estado } from '../motor';
import { avanzar, jugadaInicial, JUGADAS, manoComentada, marcador, momento, PREFIEREN, PUNTOS_PREVIOS } from './guion';

/** Juega la jugada inicial abriendo con `primera`. */
function jugar(primera: Carta): Estado {
  let e = aplicar(jugadaInicial(), { tipo: 'jugar', jugador: 0, carta: primera });
  while (e.fase === 'jugando') {
    const j = e.turno!;
    const legales = cartasLegales(e, j);
    const carta = PREFIEREN[j]?.find((c) => legales.includes(c)) ?? legales[0]!;
    e = aplicar(e, { tipo: 'jugar', jugador: j, carta });
  }
  return e;
}

describe('el guion del tutorial', () => {
  it('zafás saliendo con el 4 y quedás en el medio saliendo con el as', () => {
    expect(marcador(jugar('copa-4'), PUNTOS_PREVIOS)).toEqual([65, 57, 8]);
    expect(marcador(jugar('oro-1'), PUNTOS_PREVIOS)).toEqual([55, 67, 8]);
  });

  it('la mano comentada cumple las reglas y termina como se cuenta', () => {
    let e = manoComentada();
    const dichos = [];
    for (let n = 0; n < JUGADAS.length; n++) {
      if (momento(n)) dichos.push(n);
      e = avanzar(e, n); // el motor rechaza cualquier jugada que no valga
    }
    expect(dichos).toHaveLength(6);
    expect(e.resultado?.puntos).toEqual([5, 47, 78, 20]);
    expect(e.resultado?.perdedores).toEqual([1, 3]);
  });
});
