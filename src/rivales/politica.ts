/** Reglas de buen jugador, rápidas: mueven a todos dentro de las simulaciones. */
import {
  cantosLegales,
  cartasLegales,
  contarPuntos,
  fuerza,
  jugadaGanadora,
  paloDe,
  puntos,
  type Carta,
  type Estado,
  type Jugada,
} from '../motor';
import type { Azar } from './suponer';

/** Cada tanto juega cualquier cosa, para que las simulaciones no sean siempre iguales. */
const DESPISTE = 0.15;

export function jugadaRapida(estado: Estado, azar: Azar): Jugada {
  const jugador = estado.turno!;
  const canto = cantosLegales(estado, jugador)[0];
  if (canto) return { tipo: 'cantar', jugador, ...canto };
  return { tipo: 'jugar', jugador, carta: elegirCarta(estado, cartasLegales(estado, jugador), azar) };
}

function menor(cartas: Carta[], costo: (c: Carta) => number): Carta {
  return cartas.reduce((mejor, c) => (costo(c) < costo(mejor) ? c : mejor));
}

function elegirCarta(estado: Estado, legales: Carta[], azar: Azar): Carta {
  if (legales.length === 1 || azar() < DESPISTE) return legales[Math.floor(azar() * legales.length)]!;

  const { mesa, triunfo, bazas, cantos, activos } = estado.mano;
  const jugador = estado.turno!;
  const totales = contarPuntos(estado.reglas.jugadores, bazas, cantos, false);
  const conBazas = activos.filter((a) => totales[a] !== null).length;
  // Quedarse afuera salva, siempre que ya haya al menos otros dos adentro.
  const quiereGanar = totales[jugador] !== null || conBazas < 2;

  /** Lo que duele soltar una carta. */
  const valor = (c: Carta) => puntos(c) * 3 + fuerza(c) + (paloDe(c) === triunfo ? 12 : 0);

  if (mesa.length === 0) {
    if (quiereGanar) {
      const as = legales.find((c) => paloDe(c) !== triunfo && fuerza(c) === 10);
      if (as) return as;
    }
    return menor(legales, valor);
  }

  const ganando = jugadaGanadora(mesa, triunfo);
  const matan = legales.filter(
    (c) => jugadaGanadora([...mesa, { jugador, carta: c }], triunfo).carta === c,
  );
  const ultimo = mesa.length === activos.length - 1;

  if (matan.length > 0) {
    // Obligado a matar (o último en jugar): si la baza es mía, que sume; si puedo, que me la saquen.
    if (ultimo) return menor(matan, (c) => -puntos(c) * 3 + fuerza(c) + (paloDe(c) === triunfo ? 12 : 0));
    return menor(matan, quiereGanar ? (c) => -valor(c) : valor);
  }

  // No gana: carga puntos al que va perdiendo por poco, o descarta lo más barato.
  const suyos = totales[ganando.jugador];
  const mios = totales[jugador];
  const leConviene = ultimo && mios !== null && suyos !== null && suyos !== undefined && suyos > mios!;
  return menor(legales, leConviene ? (c) => -puntos(c) * 3 + (paloDe(c) === triunfo ? 30 : 0) : valor);
}
