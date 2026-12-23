import { describe, expect, it } from 'vitest';
import { escenario } from './ayudas-de-prueba';
import { aplicar, cantosLegales, jugadasLegales } from './partido';

const conCantos = () =>
  escenario({
    cartas: [
      ['oro-1', 'oro-12', 'oro-11', 'copa-12', 'copa-11', 'basto-2'],
      ['oro-2', 'copa-2', 'copa-4', 'copa-5', 'copa-6', 'copa-7'],
      ['oro-4', 'espada-2', 'espada-4', 'espada-5', 'espada-6', 'espada-7'],
    ],
  });

/** El asiento 0 gana la primera baza con el as de oro. */
function trasGanar() {
  let e = conCantos();
  for (const [jugador, carta] of [[0, 'oro-1'], [1, 'oro-2'], [2, 'oro-4']] as const) {
    e = aplicar(e, { tipo: 'jugar', jugador, carta });
  }
  return e;
}

describe('cantos', () => {
  it('no se puede cantar sin haber ganado una baza', () => {
    expect(cantosLegales(conCantos(), 0)).toEqual([]);
  });

  it('después de ganar ofrece 40 del triunfo y 20 del otro palo', () => {
    expect(cantosLegales(trasGanar(), 0)).toEqual([
      { canto: 'cuarenta', palo: 'oro' },
      { canto: 'veinte', palo: 'copa' },
    ]);
  });

  it('un solo canto por baza', () => {
    const e = aplicar(trasGanar(), { tipo: 'cantar', jugador: 0, canto: 'cuarenta', palo: 'oro' });
    expect(cantosLegales(e, 0)).toEqual([]);
    expect(jugadasLegales(e).every((j) => j.tipo === 'jugar')).toBe(true);
    expect(() => aplicar(e, { tipo: 'cantar', jugador: 0, canto: 'veinte', palo: 'copa' })).toThrow();
  });

  it('cantar es optativo y la oportunidad se pierde al salir', () => {
    const e = aplicar(trasGanar(), { tipo: 'jugar', jugador: 0, carta: 'basto-2' });
    expect(e.mano.puedeCantar).toBe(false);
  });

  it('no se repite un palo ya cantado', () => {
    const e = escenario({
      cartas: [['copa-12', 'copa-11'], ['oro-2', 'oro-4'], ['oro-5', 'oro-6']],
      mano: { puedeCantar: true, cantos: [{ canto: 'veinte', jugador: 0, palo: 'copa' }] },
    });
    expect(cantosLegales(e, 0)).toEqual([]);
  });

  it('necesita las dos cartas todavía en la mano', () => {
    const e = escenario({
      cartas: [['copa-12'], ['oro-2'], ['oro-5']],
      mano: { puedeCantar: true },
    });
    expect(cantosLegales(e, 0)).toEqual([]);
  });

  it.each([
    ['reyes', 12],
    ['caballos', 11],
  ] as const)('tute de %s: la mano termina y pierden todos los demás', (de, n) => {
    const e = escenario({
      cartas: [[`oro-${n}`, `copa-${n}`, `espada-${n}`, `basto-${n}`], ['oro-2'], ['oro-4'], ['oro-5']],
      mano: { puedeCantar: true, bazas: [{ ganador: 0, jugadas: [] }] },
    });
    const fin = aplicar(e, { tipo: 'cantar', jugador: 0, canto: 'tute', de });
    expect(fin.fase).toBe('fin-mano');
    expect(fin.turno).toBeNull();
    expect(fin.resultado).toMatchObject({ motivo: 'tute', perdedores: [1, 2, 3] });
    expect(fin.jugadores.map((j) => j.derrotas)).toEqual([0, 1, 1, 1]);
  });
});
