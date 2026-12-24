import { describe, expect, it } from 'vitest';
import { aplicar, crearPartido, jugadasLegales, vistaDe } from '../motor';
import { conCartaTirada } from './anticipo';

describe('carta anticipada', () => {
  it('se ve igual que lo que después confirma el motor', () => {
    const estado = crearPartido({ jugadores: 4, derrotas: 2 }, 3);
    const jugada = jugadasLegales(estado).find((j) => j.tipo === 'jugar')!;
    if (jugada.tipo !== 'jugar') throw new Error('No hay carta para jugar');
    const antes = vistaDe(estado, jugada.jugador);
    const despues = vistaDe(aplicar(estado, jugada), jugada.jugador);
    const anticipo = conCartaTirada(antes, jugada.carta);
    expect(anticipo.mano.misCartas).toEqual(despues.mano.misCartas);
    expect(anticipo.mano.mesa).toEqual(despues.mano.mesa);
    expect(anticipo.mano.cantidadCartas).toEqual(despues.mano.cantidadCartas);
  });
});
