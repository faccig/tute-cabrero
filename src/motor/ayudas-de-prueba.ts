import { MAZO, type Carta, type Palo } from './cartas';
import { crearPartido } from './partido';
import type { Asiento, CantidadJugadores, Estado, LimiteDerrotas, Mano } from './tipos';

/** Un estado armado a mano, para probar una situación puntual. */
export function escenario(opciones: {
  cartas: Carta[][];
  triunfo?: Palo;
  turno?: Asiento;
  derrotas?: number[];
  limite?: LimiteDerrotas;
  mano?: Partial<Mano>;
}): Estado {
  const n = opciones.cartas.length as CantidadJugadores;
  const base = crearPartido({ jugadores: n, derrotas: opciones.limite ?? 4 }, 1);
  const turno = opciones.turno ?? 0;
  return {
    ...base,
    turno,
    eventos: [],
    jugadores: base.jugadores.map((_, a) => ({ derrotas: opciones.derrotas?.[a] ?? 0, eliminado: false })),
    mano: {
      ...base.mano,
      numero: 2,
      mano: turno,
      triunfo: opciones.triunfo ?? 'oro',
      cartas: structuredClone(opciones.cartas),
      sobrante: null,
      muestra: null,
      cambios: [],
      ...opciones.mano,
    },
  };
}

/** Arma un mazo para repartir desde `primero`, con `manos[i]` para cada asiento. */
export function mazoPara(manos: Carta[][], primero: Asiento, sobra?: Carta): Carta[] {
  const n = manos.length;
  const porJugador = Math.floor(MAZO.length / n);
  const usadas = new Set([...manos.flat(), ...(sobra ? [sobra] : [])]);
  const resto = MAZO.filter((c) => !usadas.has(c));
  const completas = manos.map((m) => [...m, ...resto.splice(0, porJugador - m.length)]);
  const mazo: Carta[] = [];
  for (let i = 0; i < porJugador; i++) {
    for (let k = 0; k < n; k++) mazo.push(completas[(primero + k) % n]![i]!);
  }
  if (MAZO.length % n) mazo.push(sobra ?? resto.shift()!);
  return mazo;
}
