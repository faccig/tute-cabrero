import { describe, expect, it } from 'vitest';
import type { ResultadoMano } from '../motor';
import { papelEnLaMano } from './textos';

const papeles = (motivo: ResultadoMano['motivo'], puntos: (number | null)[], perdedores: number[]) =>
  puntos.map((_, a) => papelEnLaMano({ motivo, puntos, perdedores }, a));

describe('por qué cada uno se salvó o perdió', () => {
  it('pierde el del medio y los que no levantaron no cuentan', () => {
    expect(papeles('del-medio', [39, 21, 70, null, null], [0])).toEqual([
      'del medio',
      'ganó a menos',
      'ganó a más',
      'no cuenta',
      'no cuenta',
    ]);
  });

  it('con dos en juego se compara quién hizo más', () => {
    expect(papeles('menos-puntos', [80, 40, null], [1])).toEqual(['más puntos', 'menos puntos', 'no cuenta']);
  });

  it('empate, capote y tute', () => {
    expect(papeles('empate', [60, 60, null], [0, 1])).toEqual(['empate', 'empate', 'no cuenta']);
    expect(papeles('capote', [null, 130, null], [0, 2])).toEqual(['sin bazas', 'hizo capote', 'sin bazas']);
    expect(papeles('capote-con-canto', [null, 150, null], [1])).toEqual(['no contás', 'capote con canto', 'no cuenta']);
    expect(papeles('tute', [null, 20, null], [0, 2])).toEqual(['perdés por el tute', 'cantó tute', 'pierde por el tute']);
  });
});
