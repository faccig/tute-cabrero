import { MAZO, type Carta } from './cartas';
import { cantosLegales, cartasLegales } from './partido';
import type { Asiento, Estado, Evento, Mano, OpcionDeCanto, Sobrante } from './tipos';

/**
 * Lo que ve una persona sentada en `yo`. Es lo único que reciben los rivales del
 * sistema y la pantalla (y lo que en la versión 2 va a mandar el servidor).
 */
export interface Vista extends Omit<Estado, 'semilla' | 'mano'> {
  yo: Asiento;
  mano: Omit<Mano, 'cartas' | 'sobrante'> & {
    misCartas: Carta[];
    /** Cuántas cartas le quedan a cada asiento. */
    cantidadCartas: number[];
    haySobrante: boolean;
    /** La carta que sobra, solo si está boca arriba. */
    sobrante: Carta | null;
  };
  /** Vacíos si no me toca. */
  cartasJugables: Carta[];
  cantosPosibles: OpcionDeCanto[];
}

export function vistaDe(estado: Estado, yo: Asiento): Vista {
  const { semilla: _semilla, mano, ...publico } = structuredClone(estado);
  const { cartas, sobrante, ...resto } = mano;

  // La carta que se levantó de boca abajo (primera mano) solo la sabe quien la levantó.
  const ocultar = <T extends { jugador: Asiento; recibe: Carta | null }>(c: T): T =>
    mano.numero === 1 && c.jugador !== yo ? { ...c, recibe: null } : c;

  return {
    ...publico,
    eventos: publico.eventos.map((ev): Evento =>
      ev.tipo === 'cambio' ? { tipo: 'cambio', cambio: ocultar(ev.cambio) } : ev,
    ),
    yo,
    mano: {
      ...resto,
      cambios: resto.cambios.map(ocultar),
      misCartas: cartas[yo]!,
      cantidadCartas: cartas.map((c) => c.length),
      haySobrante: sobrante !== null,
      sobrante: sobrante?.visible ? sobrante.carta : null,
    },
    cartasJugables: cartasLegales(estado, yo),
    cantosPosibles: cantosLegales(estado, yo),
  };
}

/** Cartas que se sabe que tiene cada asiento, por lo que se vio en la mesa. */
export function cartasSabidas(vista: Vista): Carta[][] {
  const { mano, yo } = vista;
  const jugadas = new Set([...mano.bazas.flatMap((b) => b.jugadas), ...mano.mesa].map((j) => j.carta));
  const sabidas = mano.cantidadCartas.map(() => new Set<Carta>());
  const anotar = (a: Asiento, c: Carta) => {
    if (!jugadas.has(c)) sabidas[a]!.add(c);
  };

  // En la primera mano sale el que tiene el 2 de oro (o el 4, si el 2 es el que sobra).
  if (mano.numero === 1 && mano.cambios.length === 0) {
    anotar(mano.mano, mano.sobrante === 'oro-2' ? 'oro-4' : 'oro-2');
  }
  if (mano.muestra) anotar(mano.muestra.jugador, mano.muestra.carta);
  for (const c of mano.cambios) {
    // Lo entregado deja de estar en esa mano; lo recibido pasa a estar.
    sabidas[c.jugador]!.delete(c.entrega);
    if (c.recibe) anotar(c.jugador, c.recibe);
  }
  for (const c of mano.cantos) {
    if (c.canto === 'tute') {
      const numero = c.de === 'reyes' ? 12 : 11;
      for (const m of MAZO.filter((m) => m.endsWith(`-${numero}`))) anotar(c.jugador, m);
    } else {
      anotar(c.jugador, `${c.palo}-12`);
      anotar(c.jugador, `${c.palo}-11`);
    }
  }
  sabidas[yo] = new Set(mano.misCartas);
  return sabidas.map((s) => [...s]);
}

/** Cartas que `yo` no sabe dónde están: las que hay que sortear para simular. */
export function cartasNoVistas(vista: Vista): Carta[] {
  const { mano } = vista;
  const vistas = new Set<Carta>([
    ...mano.bazas.flatMap((b) => b.jugadas.map((j) => j.carta)),
    ...mano.mesa.map((j) => j.carta),
    ...cartasSabidas(vista).flat(),
  ]);
  if (mano.sobrante) vistas.add(mano.sobrante);
  return MAZO.filter((c) => !vistas.has(c));
}

/**
 * Arma un estado completo a partir de una vista y un reparto supuesto de las cartas
 * ajenas, para simular con `aplicar`. La semilla es falsa: no sirve para seguir
 * más allá de la mano en curso.
 */
export function estadoSupuesto(vista: Vista, cartas: Carta[][], sobrante: Carta | null = null): Estado {
  const { yo: _yo, mano, cartasJugables: _j, cantosPosibles: _c, ...publico } = structuredClone(vista);
  const { misCartas, cantidadCartas, haySobrante, sobrante: aLaVista, ...resto } = mano;

  cantidadCartas.forEach((n, a) => {
    if (cartas[a]?.length !== n) throw new Error(`El asiento ${a} tiene que tener ${n} cartas`);
  });
  const oculta = aLaVista ?? sobrante;
  const sobra: Sobrante | null =
    haySobrante && oculta ? { carta: oculta, visible: aLaVista !== null } : null;
  if (haySobrante && !sobra) throw new Error('Falta suponer la carta que sobra');

  return {
    ...publico,
    semilla: 0,
    mano: { ...resto, cartas: structuredClone(cartas), sobrante: sobra },
  };
}
