import { describe, expect, it } from 'vitest';
import { escenario } from './ayudas-de-prueba';
import { puntos } from './cartas';
import { aplicar, crearPartido, jugadasLegales, JugadaInvalida } from './partido';
import type { CantidadJugadores, Estado, LimiteDerrotas } from './tipos';

function terminar(e: Estado): Estado {
  while (e.fase === 'jugando') e = aplicar(e, jugadasLegales(e).at(-1)!);
  return e;
}

/** Tute del asiento 0: pierden todos los demás. */
function tute(derrotas: number[], limite: LimiteDerrotas = 4, esDesempate = false) {
  const e = escenario({
    cartas: derrotas.map((_, i) => (i === 0 ? ['oro-12', 'copa-12', 'espada-12', 'basto-12'] : [])),
    derrotas,
    limite,
    mano: { puedeCantar: true, esDesempate },
  });
  return aplicar(e, { tipo: 'cantar', jugador: 0, canto: 'tute', de: 'reyes' });
}

/** Última baza en la que los tres quedan 60/60/10: pierden los tres. */
function empateTotal(derrotas: number[], esDesempate = false) {
  const e = escenario({
    cartas: [['oro-2'], ['oro-4'], ['oro-5']],
    derrotas,
    mano: {
      esDesempate,
      bazas: [
        { ganador: 0, jugadas: [{ jugador: 0, carta: 'copa-1' }] },
        { ganador: 1, jugadas: [{ jugador: 1, carta: 'basto-1' }] },
      ],
      cantos: [
        { canto: 'cuarenta', jugador: 0, palo: 'oro' },
        { canto: 'cuarenta', jugador: 1, palo: 'oro' },
      ],
    },
  });
  return terminar(e);
}

describe('partido', () => {
  it('cada mano perdida suma una derrota', () => {
    const e = escenario({ cartas: [['oro-1'], ['oro-7'], ['oro-6']] });
    const fin = terminar(e);
    expect(fin.resultado!.motivo).toBe('capote');
    expect(fin.jugadores.map((j) => j.derrotas)).toEqual([0, 1, 1]);
  });

  it.each([2, 3, 4] as const)('con %i derrotas queda afuera', (limite) => {
    const fin = tute([0, limite - 1, 0, 0, 0], limite);
    expect(fin.jugadores[1]).toEqual({ derrotas: limite, eliminado: true });
    expect(fin.resultado!.eliminados).toEqual([1]);
    expect(fin.fase).toBe('fin-mano');
  });

  it('termina con menos de tres jugadores: ganan los dos que quedan', () => {
    const fin = tute([0, 3, 0]);
    expect(fin.fase).toBe('fin-partido');
    expect(fin.ganadores).toEqual([0, 2]);
    expect(jugadasLegales(fin)).toEqual([]);
    expect(() => aplicar(fin, { tipo: 'repartir' })).toThrow(JugadaInvalida);
  });

  it('puede ganar uno solo', () => {
    expect(tute([0, 3, 3]).ganadores).toEqual([0]);
  });

  it('el que quedó afuera no recibe cartas en la mano siguiente', () => {
    const e = aplicar(tute([0, 3, 0, 0]), { tipo: 'repartir' });
    expect(e.mano.activos).toEqual([0, 2, 3]);
    expect(e.mano.cartas.map((c) => c.length)).toEqual([13, 0, 13, 13]);
  });

  it('si quedan afuera todos a la vez, hay vuelta de desempate', () => {
    const fin = empateTotal([3, 3, 3]);
    expect(fin.resultado).toMatchObject({ perdedores: [0, 1, 2], eliminados: [], vaADesempate: true });
    expect(fin.fase).toBe('fin-mano');
    const otra = aplicar(fin, { tipo: 'repartir' });
    expect(otra.mano.esDesempate).toBe(true);
    expect(otra.mano.activos).toEqual([0, 1, 2]);
  });

  it('el desempate se repite si vuelven a perder todos', () => {
    const fin = empateTotal([4, 4, 4], true);
    expect(fin.resultado!.vaADesempate).toBe(true);
    expect(fin.jugadores.every((j) => !j.eliminado)).toBe(true);
  });

  it('el desempate termina cuando alguien se salva', () => {
    const fin = tute([4, 4, 4], 4, true);
    expect(fin.fase).toBe('fin-partido');
    expect(fin.ganadores).toEqual([0]);
  });

  it('si del desempate se salvan tres o más, el partido sigue', () => {
    const e = escenario({
      cartas: [['oro-1'], ['oro-7'], ['oro-6'], ['oro-5']],
      derrotas: [4, 4, 4, 4],
      mano: {
        esDesempate: true,
        bazas: [
          { ganador: 1, jugadas: [{ jugador: 0, carta: 'copa-1' }] },
          { ganador: 2, jugadas: [{ jugador: 0, carta: 'basto-12' }] },
        ],
      },
    });
    const fin = terminar(e);
    // 10 + diez de última para el 0, 11 para el 1 y 4 para el 2: pierde solo el 1.
    expect(fin.resultado!.perdedores).toEqual([1]);
    expect(fin.fase).toBe('fin-mano');
    expect(fin.jugadores.map((j) => j.derrotas)).toEqual([3, 4, 3, 3]);
  });

  it('no modifica el estado que recibe', () => {
    const e = crearPartido({ jugadores: 4, derrotas: 4 }, 3);
    const copia = structuredClone(e);
    aplicar(e, jugadasLegales(e)[0]!);
    expect(e).toEqual(copia);
  });

  it('rechaza jugadas fuera de turno o con cartas que no tiene', () => {
    const e = crearPartido({ jugadores: 4, derrotas: 4 }, 3);
    const otro = (e.turno! + 1) % 4;
    expect(() => aplicar(e, { tipo: 'jugar', jugador: otro, carta: e.mano.cartas[otro]![0]! })).toThrow(JugadaInvalida);
    expect(() => aplicar(e, { tipo: 'jugar', jugador: e.turno!, carta: e.mano.cartas[otro]![0]! })).toThrow(JugadaInvalida);
    expect(() => aplicar(e, { tipo: 'repartir' })).toThrow(JugadaInvalida);
  });

  it('rechaza reglas fuera de rango', () => {
    expect(() => crearPartido({ jugadores: 6 as CantidadJugadores, derrotas: 4 }, 1)).toThrow();
    expect(() => crearPartido({ jugadores: 3, derrotas: 5 as LimiteDerrotas }, 1)).toThrow();
  });

  it('partidos enteros al azar terminan y los puntos cierran', () => {
    for (let semilla = 0; semilla < 600; semilla++) {
      const jugadores = (3 + (semilla % 3)) as CantidadJugadores;
      const derrotas = (2 + (Math.floor(semilla / 3) % 3)) as LimiteDerrotas;
      let e = crearPartido({ jugadores, derrotas }, semilla);
      let azar = semilla;
      for (let pasos = 0; e.fase !== 'fin-partido'; pasos++) {
        expect(pasos).toBeLessThan(5000);
        const posibles = jugadasLegales(e);
        azar = (azar * 48271 + 11) % 2147483647;
        e = aplicar(e, posibles[azar % posibles.length]!);
        if (e.resultado && e.resultado.motivo !== 'tute') {
          const deCartas = e.mano.sobrante ? puntos(e.mano.sobrante.carta) : 0;
          const cantado = e.mano.cantos.reduce((s, c) => s + (c.canto === 'cuarenta' ? 40 : 20), 0);
          const total = e.resultado.puntos.reduce<number>((s, p) => s + (p ?? 0), 0);
          expect(total).toBe(130 - deCartas + cantado);
          expect(e.resultado.perdedores.length).toBeGreaterThan(0);
        }
      }
      expect(e.ganadores!.length).toBeGreaterThan(0);
      expect(e.ganadores!.length).toBeLessThan(3);
    }
  });
});
