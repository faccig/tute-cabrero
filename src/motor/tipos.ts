import type { Carta, Palo } from './cartas';

/**
 * Los jugadores son asientos numerados 0..n-1. El turno pasa de i al siguiente
 * (i + 1) % n; en la pantalla ese siguiente es el de la derecha.
 */
export type Asiento = number;

export type CantidadJugadores = 3 | 4 | 5;
export type LimiteDerrotas = 2 | 3 | 4;

export interface Reglas {
  jugadores: CantidadJugadores;
  /** Derrotas para quedar afuera. */
  derrotas: LimiteDerrotas;
}

export interface EstadoJugador {
  derrotas: number;
  eliminado: boolean;
}

export interface JugadaEnMesa {
  jugador: Asiento;
  carta: Carta;
}

export interface Baza {
  jugadas: JugadaEnMesa[];
  ganador: Asiento;
}

export type Canto =
  | { canto: 'veinte' | 'cuarenta'; jugador: Asiento; palo: Palo }
  | { canto: 'tute'; jugador: Asiento; de: 'reyes' | 'caballos' };

export type OpcionDeCanto =
  | { canto: 'veinte' | 'cuarenta'; palo: Palo }
  | { canto: 'tute'; de: 'reyes' | 'caballos' };

/** Cambio de la carta que sobra (solo cuando juegan tres). */
export interface Cambio {
  jugador: Asiento;
  entrega: Carta;
  /** En la primera mano del partido la carta está boca abajo: los demás no la ven (null en su vista). */
  recibe: Carta | null;
}

export interface Sobrante {
  carta: Carta;
  visible: boolean;
}

export interface Mano {
  numero: number;
  /** Quienes juegan esta mano, en orden de asiento. */
  activos: Asiento[];
  repartidor: Asiento;
  /** El que es mano: sale en la primera baza. */
  mano: Asiento;
  triunfo: Palo;
  /** Indexado por asiento; vacío para los que no juegan. */
  cartas: Carta[][];
  sobrante: Sobrante | null;
  /** Última carta repartida, a la vista (4 y 5 jugadores, salvo la primera mano). */
  muestra: JugadaEnMesa | null;
  cambios: Cambio[];
  mesa: JugadaEnMesa[];
  bazas: Baza[];
  cantos: Canto[];
  /** El que ganó la última baza todavía puede cantar antes de salir. */
  puedeCantar: boolean;
  esDesempate: boolean;
}

export type MotivoDerrota =
  | 'menos-puntos'
  | 'del-medio'
  | 'empate'
  | 'capote'
  | 'capote-con-canto'
  | 'tute';

export interface ResultadoMano {
  /** Puntos por asiento (cartas + cantos + diez de última). null: no jugó o no hizo bazas. */
  puntos: (number | null)[];
  perdedores: Asiento[];
  motivo: MotivoDerrota;
  /** Quienes quedaron afuera con esta mano. */
  eliminados: Asiento[];
  /** Todos los que seguían llegaron al límite a la vez: se juega una vuelta de desempate. */
  vaADesempate: boolean;
}

export type Fase = 'jugando' | 'fin-mano' | 'fin-partido';

/** Estado completo, serializable a JSON. Incluye las cartas de todos: no mostrárselo a un rival. */
export interface Estado {
  reglas: Reglas;
  semilla: number;
  fase: Fase;
  jugadores: EstadoJugador[];
  mano: Mano;
  /** A quién le toca; null si la mano o el partido terminaron. */
  turno: Asiento | null;
  resultado: ResultadoMano | null;
  ganadores: Asiento[] | null;
  /** Lo que pasó con la última jugada, para animar y anunciar. */
  eventos: Evento[];
}

export type Jugada =
  | { tipo: 'jugar'; jugador: Asiento; carta: Carta }
  | ({ tipo: 'cantar'; jugador: Asiento } & OpcionDeCanto)
  /** Reparte la mano siguiente; solo en fase `fin-mano`. */
  | { tipo: 'repartir' };

export type Evento =
  | { tipo: 'reparto'; numero: number; mano: Asiento; triunfo: Palo }
  | { tipo: 'cambio'; cambio: Cambio }
  | { tipo: 'carta'; jugador: Asiento; carta: Carta }
  | { tipo: 'canto'; canto: Canto }
  | { tipo: 'baza'; baza: Baza }
  | { tipo: 'fin-mano'; resultado: ResultadoMano }
  | { tipo: 'fin-partido'; ganadores: Asiento[] };
