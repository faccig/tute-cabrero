import { describe, expect, it } from 'vitest';
import { cartasJugables, jugadaGanadora } from './bazas';
import type { Carta } from './cartas';

const mesa = (...cartas: Carta[]) => cartas.map((carta, jugador) => ({ jugador, carta }));

describe('qué se puede tirar (triunfo oro)', () => {
  const jugables = (mano: Carta[], ...enMesa: Carta[]) => cartasJugables(mano, mesa(...enMesa), 'oro');

  it('el que sale tira la que quiera', () => {
    expect(jugables(['copa-2', 'oro-1'])).toEqual(['copa-2', 'oro-1']);
  });

  it('con el palo de salida y pudiendo matar, tiene que matar', () => {
    expect(jugables(['copa-2', 'copa-1', 'copa-3', 'oro-1'], 'copa-12')).toEqual(['copa-1', 'copa-3']);
  });

  it('tiene que superar todo lo tirado, no solo la salida', () => {
    expect(jugables(['copa-12', 'copa-1'], 'copa-4', 'copa-3')).toEqual(['copa-1']);
  });

  it('con el palo pero sin poder matar, cualquiera de ese palo', () => {
    expect(jugables(['copa-2', 'copa-4', 'oro-1'], 'copa-12')).toEqual(['copa-2', 'copa-4']);
  });

  it('si ya mataron con triunfo, del palo de salida puede tirar cualquiera', () => {
    expect(jugables(['copa-1', 'copa-2', 'oro-1'], 'copa-4', 'oro-2')).toEqual(['copa-1', 'copa-2']);
  });

  it('sin el palo, tiene que matar con triunfo', () => {
    expect(jugables(['oro-2', 'oro-1', 'basto-3'], 'copa-4')).toEqual(['oro-2', 'oro-1']);
    expect(jugables(['oro-2', 'oro-1', 'basto-3'], 'copa-4', 'oro-5')).toEqual(['oro-1']);
  });

  it('sin el palo y sin triunfo que mate, cualquiera (no está obligado a tirar triunfo)', () => {
    const mano: Carta[] = ['oro-2', 'basto-3'];
    expect(jugables(mano, 'copa-4', 'oro-5')).toEqual(mano);
    expect(jugables(['basto-3', 'espada-1'], 'copa-4')).toEqual(['basto-3', 'espada-1']);
  });

  it('si la salida es triunfo, hay que superarlo', () => {
    expect(jugables(['oro-2', 'oro-1', 'copa-1'], 'oro-12')).toEqual(['oro-1']);
  });
});

describe('quién gana la baza', () => {
  it('la carta más alta del palo de salida', () => {
    expect(jugadaGanadora(mesa('copa-12', 'basto-1', 'copa-3'), 'oro').jugador).toBe(2);
  });

  it('el triunfo más alto', () => {
    expect(jugadaGanadora(mesa('copa-1', 'oro-2', 'oro-7', 'copa-3'), 'oro').jugador).toBe(2);
  });
});
