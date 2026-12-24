import { describe, expect, it } from 'vitest';
import { aplicar, crearPartido, jugadasLegales } from './partido';
import { cartasNoVistas, cartasSabidas, estadoSupuesto, vistaDe } from './vista';

describe('vista de un jugador', () => {
  it('no incluye la semilla ni las cartas ajenas', () => {
    const e = crearPartido({ jugadores: 5, derrotas: 4 }, 11);
    const v = vistaDe(e, 2);
    const texto = JSON.stringify(v);
    expect(texto).not.toContain('semilla');
    for (const c of e.mano.cartas[3]!.filter((c) => c !== 'oro-2')) expect(texto).not.toContain(`"${c}"`);
    expect(v.mano.misCartas).toEqual(e.mano.cartas[2]);
    expect(v.mano.cantidadCartas).toEqual([8, 8, 8, 8, 8]);
  });

  it('en la primera mano de a tres, solo el que cambió sabe qué levantó', () => {
    let semilla = 0;
    let e = crearPartido({ jugadores: 3, derrotas: 4 }, semilla);
    while (e.mano.cambios.length === 0) e = crearPartido({ jugadores: 3, derrotas: 4 }, ++semilla);
    const { jugador, recibe } = e.mano.cambios[0]!;
    const otro = vistaDe(e, (jugador + 1) % 3);
    expect(otro.mano.cambios[0]!.recibe).toBeNull();
    expect(otro.eventos.find((x) => x.tipo === 'cambio')).toMatchObject({ cambio: { recibe: null } });
    expect(cartasNoVistas(otro)).toContain(recibe);
    expect(vistaDe(e, jugador).mano.cambios[0]!.recibe).toBe(recibe);
  });

  it.each([3, 4, 5] as const)('con %i: lo sabido es cierto y se puede simular hasta el final', (jugadores) => {
    for (let semilla = 0; semilla < 150; semilla++) {
      let e = crearPartido({ jugadores, derrotas: 2 }, semilla);
      for (let paso = 0; paso < 70 && e.fase !== 'fin-partido'; paso++) {
        const yo = e.turno ?? 0;
        const v = vistaDe(e, yo);
        const sabidas = cartasSabidas(v);
        sabidas.forEach((cartas, a) => {
          for (const c of cartas) expect(e.mano.cartas[a]).toContain(c);
        });

        // Sorteo trivial: reparte lo no visto respetando lo sabido.
        const libres = cartasNoVistas(v);
        const supuestas = sabidas.map((s, a) => [...s, ...libres.splice(0, v.mano.cantidadCartas[a]! - s.length)]);
        let s = estadoSupuesto(v, supuestas, libres[0] ?? null);
        if (s.fase === 'jugando') {
          while (s.fase === 'jugando') s = aplicar(s, jugadasLegales(s)[0]!);
          expect(s.resultado).not.toBeNull();
        }

        const posibles = jugadasLegales(e);
        e = aplicar(e, posibles[(semilla + paso) % posibles.length]!);
      }
    }
  // Juega miles de manos: en una máquina lenta pasa los 5 s que da Vitest.
  }, 30_000);
});
