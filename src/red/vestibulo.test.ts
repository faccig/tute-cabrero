import { describe, expect, it } from 'vitest';
import { anotar, completar, type SalaAbierta } from './vestibulo';

let n = 0;
const nuevo = () => `S${n++}`;
const tamanos = (salas: SalaAbierta[]) => salas.map((s) => `${s.jugadores}:${s.personas}`);

describe('lista de salas', () => {
  it('siempre hay una de 3, de 4 y de 5', () => {
    expect(tamanos(completar([], nuevo))).toEqual(['3:0', '4:0', '5:0']);
  });

  it('cuando una se llena o empieza, aparece otra', () => {
    const [tres] = completar([], nuevo);
    const llena = completar(anotar(completar([], nuevo), { ...tres!, personas: 3 }, true), nuevo);
    expect(tamanos(llena)).toContain('3:0');
    const empezada = completar(anotar([{ ...tres!, personas: 1 }], tres!, false), nuevo);
    expect(empezada.map((s) => s.codigo)).not.toContain(tres!.codigo);
    expect(tamanos(empezada)).toEqual(['3:0', '4:0', '5:0']);
  });

  it('si una con gente tiene lugar, no ofrece otra vacía igual', () => {
    const salas = completar([{ codigo: 'A', jugadores: 3, personas: 1 }, { codigo: 'B', jugadores: 3, personas: 0 }], nuevo);
    expect(tamanos(salas)).toEqual(['3:1', '4:0', '5:0']);
  });
});
