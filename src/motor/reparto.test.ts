import { describe, expect, it } from 'vitest';
import { mazoPara } from './ayudas-de-prueba';
import { fuerza, MAZO, puntos, type Carta } from './cartas';
import { crearPartido } from './partido';
import { repartirMazo, type DatosDeReparto } from './reparto';

const datos = (n: number, mas: Partial<DatosDeReparto> = {}): DatosDeReparto => ({
  asientos: n,
  activos: Array.from({ length: n }, (_, i) => i),
  semilla: 1,
  numero: 2,
  manoAnterior: 0,
  esDesempate: false,
  ...mas,
});
const primera = (n: number) => datos(n, { numero: 1, manoAnterior: null });

describe('mazo', () => {
  it('40 cartas, 120 puntos', () => {
    expect(new Set(MAZO).size).toBe(40);
    expect(MAZO.reduce((s, c) => s + puntos(c), 0)).toBe(120);
  });

  it('fuerza: as, 3, rey, caballo, sota, 7, 6, 5, 4, 2', () => {
    const orden: Carta[] = ['oro-1', 'oro-3', 'oro-12', 'oro-11', 'oro-10', 'oro-7', 'oro-6', 'oro-5', 'oro-4', 'oro-2'];
    expect([...orden].sort((a, b) => fuerza(b) - fuerza(a))).toEqual(orden);
    expect(orden.map(puntos)).toEqual([11, 10, 4, 3, 2, 0, 0, 0, 0, 0]);
  });
});

describe('reparto', () => {
  it('el mazo armado para las pruebas tiene las 40 cartas', () => {
    expect(new Set(mazoPara([['oro-1'], [], []], 1, 'copa-3')).size).toBe(40);
  });

  it.each([
    [3, 13],
    [4, 10],
    [5, 8],
  ])('con %i jugadores reparte %i cartas a cada uno', (n, cuantas) => {
    const m = repartirMazo(MAZO, datos(n));
    expect(m.cartas.map((c) => c.length)).toEqual(Array(n).fill(cuantas));
    expect(m.sobrante !== null).toBe(n === 3);
  });

  it('la misma semilla repite la mano y otra semilla la cambia', () => {
    const reglas = { jugadores: 4, derrotas: 4 } as const;
    expect(crearPartido(reglas, 7)).toEqual(crearPartido(reglas, 7));
    expect(crearPartido(reglas, 7).mano.cartas).not.toEqual(crearPartido(reglas, 8).mano.cartas);
  });

  it.each([3, 4, 5])('primera mano con %i: triunfo oro y es mano el del 2 de oro', (n) => {
    for (let semilla = 0; semilla < 40; semilla++) {
      const e = crearPartido({ jugadores: n as 3 | 4 | 5, derrotas: 4 }, semilla);
      expect(e.mano.triunfo).toBe('oro');
      expect(e.turno).toBe(e.mano.mano);
      // Si lo cambió, ya no lo tiene: figura en el cambio.
      const tenia =
        e.mano.cambios[0]?.jugador ??
        e.mano.cartas.findIndex((c) => c.includes(e.mano.sobrante?.carta === 'oro-2' ? 'oro-4' : 'oro-2'));
      expect(e.mano.mano).toBe(tenia);
      expect(e.mano.repartidor).toBe((e.mano.mano + n - 1) % n);
    }
  });

  it.each([4, 5])('después, con %i, el triunfo es la última carta repartida, a la vista', (n) => {
    const m = repartirMazo(MAZO, datos(n));
    expect(m.muestra!.carta).toBe(MAZO[39]);
    expect(m.muestra!.jugador).toBe(m.repartidor);
    expect(m.cartas[m.repartidor]).toContain(MAZO[39]);
    expect(m.triunfo).toBe('basto');
  });

  it('el mano pasa al de la derecha y reparte el que fue mano', () => {
    const m = repartirMazo(MAZO, datos(4, { manoAnterior: 3 }));
    expect(m.mano).toBe(0);
    expect(m.repartidor).toBe(3);
  });

  it('saltea a los que quedaron afuera', () => {
    const m = repartirMazo(MAZO, datos(5, { activos: [0, 2, 4], manoAnterior: 0 }));
    expect(m.mano).toBe(2);
    expect(m.repartidor).toBe(0);
    expect(m.cartas.map((c) => c.length)).toEqual([13, 0, 13, 0, 13]);
  });

  it('si el mano anterior quedó afuera, es mano el siguiente que sigue', () => {
    const m = repartirMazo(MAZO, datos(5, { activos: [0, 1, 3, 4], manoAnterior: 2 }));
    expect(m.mano).toBe(3);
    expect(m.repartidor).toBe(1);
  });
});

describe('cambio de la carta que sobra (de a 3)', () => {
  it('primera mano: el 2 de oro la cambia sin mostrarla y el 2 queda boca arriba', () => {
    const m = repartirMazo(mazoPara([[], ['oro-2'], []], 0, 'copa-1'), primera(3));
    expect(m.cambios).toEqual([{ jugador: 1, entrega: 'oro-2', recibe: 'copa-1' }]);
    expect(m.cartas[1]).toContain('copa-1');
    expect(m.sobrante).toEqual({ carta: 'oro-2', visible: true });
    expect(m.mano).toBe(1);
    expect(m.triunfo).toBe('oro');
  });

  it('primera mano: si sobra el 2 de oro no hay cambio y es mano el del 4 de oro', () => {
    const m = repartirMazo(mazoPara([[], [], ['oro-4']], 0, 'oro-2'), primera(3));
    expect(m.cambios).toEqual([]);
    expect(m.mano).toBe(2);
  });

  it.each(['copa-1', 'copa-3', 'copa-12', 'copa-11', 'copa-10'] as Carta[])(
    'sobra %s: la cambia el 7 y después el 2 cambia por el 7',
    (sobra) => {
      const m = repartirMazo(mazoPara([['copa-7'], ['copa-2'], []], 1, sobra), datos(3));
      expect(m.triunfo).toBe('copa');
      expect(m.cambios).toEqual([
        { jugador: 0, entrega: 'copa-7', recibe: sobra },
        { jugador: 1, entrega: 'copa-2', recibe: 'copa-7' },
      ]);
      expect(m.sobrante).toEqual({ carta: 'copa-2', visible: true });
      expect(m.cartas[0]).toContain(sobra);
      expect(m.cartas[1]).toContain('copa-7');
    },
  );

  it('el mismo jugador con el 7 y el 2 hace los dos cambios', () => {
    const m = repartirMazo(mazoPara([['copa-7', 'copa-2'], [], []], 1, 'copa-1'), datos(3));
    expect(m.cartas[0]).toEqual(expect.arrayContaining(['copa-1', 'copa-7']));
    expect(m.sobrante!.carta).toBe('copa-2');
  });

  it.each(['copa-7', 'copa-6', 'copa-5'] as Carta[])('sobra %s: la cambia el 2', (sobra) => {
    const m = repartirMazo(mazoPara([[], [], ['copa-2']], 1, sobra), datos(3));
    expect(m.cambios).toEqual([{ jugador: 2, entrega: 'copa-2', recibe: sobra }]);
    expect(m.sobrante!.carta).toBe('copa-2');
  });

  it.each(['copa-4', 'copa-2'] as Carta[])('sobra %s: no se cambia', (sobra) => {
    const m = repartirMazo(mazoPara([[], [], []], 1, sobra), datos(3));
    expect(m.cambios).toEqual([]);
    expect(m.sobrante).toEqual({ carta: sobra, visible: true });
  });

  it('al bajar de 4 a 3 en medio del partido vale la regla de las manos siguientes', () => {
    const d = datos(4, { activos: [0, 1, 2], numero: 9 });
    const mazo = mazoPara([['copa-2'], [], []], 1, 'copa-5');
    const m = repartirMazo(mazo, d);
    expect(m.triunfo).toBe('copa');
    expect(m.cambios).toEqual([{ jugador: 0, entrega: 'copa-2', recibe: 'copa-5' }]);
  });
});
