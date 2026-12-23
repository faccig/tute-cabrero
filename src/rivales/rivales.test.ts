import { describe, expect, it } from 'vitest';
import {
  aplicar,
  cartasSabidas,
  crearPartido,
  vistaDe,
  type CantidadJugadores,
  type Estado,
} from '../motor';
import { escenario } from '../motor/ayudas-de-prueba';
import { elegirJugada } from './index';
import { restricciones, sorteador, type Azar } from './suponer';

function azarFijo(semilla: number): Azar {
  let a = semilla;
  return () => (a = (a * 48271) % 2147483647) / 2147483647;
}

function jugarPartido(n: CantidadJugadores, semilla: number, mirar?: (e: Estado) => void) {
  const azar = azarFijo(semilla);
  let estado = crearPartido({ jugadores: n, derrotas: 2 }, semilla);
  for (let pasos = 0; estado.fase !== 'fin-partido'; pasos++) {
    expect(pasos).toBeLessThan(5000);
    mirar?.(estado);
    estado =
      estado.fase === 'fin-mano'
        ? aplicar(estado, { tipo: 'repartir' })
        : aplicar(estado, elegirJugada(vistaDe(estado, estado.turno!), { mundos: 8, azar }));
  }
  return estado;
}

describe('rivales', () => {
  it.each([3, 4, 5] as const)('terminan partidos de %i jugadores con jugadas válidas', (n) => {
    for (let semilla = 1; semilla <= 3; semilla++) {
      expect(jugarPartido(n, semilla).ganadores!.length).toBeGreaterThan(0);
    }
  });

  it.each([3, 4, 5] as const)('nunca suponen algo que contradiga las cartas reales (%i)', (n) => {
    jugarPartido(n, 7, (estado) => {
      if (estado.fase !== 'jugando') return;
      const vista = vistaDe(estado, estado.turno!);
      const puede = restricciones(vista);
      estado.mano.cartas.forEach((reales, a) => {
        expect(reales.filter((c) => !puede[a]!(c))).toEqual([]);
      });
      const mundo = sorteador(vista, azarFijo(3))();
      const sabidas = cartasSabidas(vista);
      mundo.mano.cartas.forEach((cartas, a) => {
        expect(cartas.length).toBe(estado.mano.cartas[a]!.length);
        expect(cartas).toEqual(expect.arrayContaining(sabidas[a]!));
      });
    });
  });

  it('cantan tute apenas pueden', () => {
    const estado = escenario({
      cartas: [['oro-12', 'copa-12', 'espada-12', 'basto-12'], ['oro-1', 'oro-3', 'oro-4', 'oro-5'], ['copa-1', 'copa-3', 'copa-4', 'copa-5']],
      mano: { puedeCantar: true },
    });
    expect(elegirJugada(vistaDe(estado, 0))).toMatchObject({ tipo: 'cantar', canto: 'tute' });
  });
});
