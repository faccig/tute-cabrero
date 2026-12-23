import { describe, expect, it } from 'vitest';
import { contarPuntos, quienPierde } from './puntaje';
import type { Canto } from './tipos';

const pierden = (totales: (number | null)[], cantos: Canto[] = []) =>
  quienPierde(totales.map((_, i) => i), totales, cantos);

describe('quién pierde la mano', () => {
  it('dos hicieron bazas: el de menos puntos', () => {
    expect(pierden([80, null, 50])).toEqual({ perdedores: [2], motivo: 'menos-puntos' });
  });

  it('dos hicieron bazas y empatan: pierden los dos', () => {
    expect(pierden([65, 65, null])).toEqual({ perdedores: [0, 1], motivo: 'empate' });
  });

  it('tres o más: pierden todos los del medio', () => {
    expect(pierden([60, 40, 20, 10])).toEqual({ perdedores: [1, 2], motivo: 'del-medio' });
    expect(pierden([10, 30, 90])).toEqual({ perdedores: [1], motivo: 'del-medio' });
  });

  it('50, 50, 20 y 10: pierde solo el de 20', () => {
    expect(pierden([50, 50, 20, 10]).perdedores).toEqual([2]);
  });

  it('60, 60 y 10: pierden los tres', () => {
    expect(pierden([60, 60, 10])).toEqual({ perdedores: [0, 1, 2], motivo: 'empate' });
  });

  it('empate abajo sin nadie en el medio: pierden todos los que hicieron bazas', () => {
    expect(pierden([90, 20, 20, null]).perdedores).toEqual([0, 1, 2]);
  });

  it('todos iguales', () => {
    expect(pierden([30, 30, 30, 30, null]).perdedores).toEqual([0, 1, 2, 3]);
  });

  it('empate en el medio: los empatados', () => {
    expect(pierden([60, 30, 30, 10]).perdedores).toEqual([1, 2]);
  });

  it('el que no hizo bazas no pierde', () => {
    expect(pierden([70, 40, 20, null]).perdedores).toEqual([1]);
  });

  it('capote sin cantar: pierden todos los demás', () => {
    expect(pierden([130, null, null])).toEqual({ perdedores: [1, 2], motivo: 'capote' });
  });

  it('capote habiendo cantado: pierde solo el que hizo capote', () => {
    const cantos: Canto[] = [{ canto: 'veinte', jugador: 0, palo: 'copa' }];
    expect(pierden([150, null, null], cantos)).toEqual({ perdedores: [0], motivo: 'capote-con-canto' });
  });
});

describe('puntos', () => {
  const baza = (ganador: number) => ({
    ganador,
    jugadas: [
      { jugador: 0, carta: 'oro-1' as const },
      { jugador: 1, carta: 'oro-3' as const },
    ],
  });

  it('suma cartas, cantos y las diez de última', () => {
    const cantos: Canto[] = [{ canto: 'cuarenta', jugador: 0, palo: 'oro' }];
    expect(contarPuntos(3, [baza(0), baza(1)], cantos, true)).toEqual([61, 31, null]);
  });
});
