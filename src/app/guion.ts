/**
 * El guion del tutorial: las cartas de las dos manos preparadas y lo que se dice
 * en cada momento. Las reglas las sigue poniendo el motor.
 */
import { aplicar, crearPartido, type Asiento, type Carta, type Estado, type Jugada } from '../motor';
import { contarPuntos } from '../motor/puntaje';

/** Un estado del motor con las cartas elegidas. Triunfo oro, sin bazas jugadas. */
function preparar(cartas: Carta[][], sale: Asiento): Estado {
  const e = crearPartido({ jugadores: cartas.length as 3 | 4, derrotas: 4 }, 1);
  e.mano = {
    ...e.mano,
    mano: sale,
    repartidor: (sale + cartas.length - 1) % cartas.length,
    triunfo: 'oro',
    cartas: cartas.map((c) => [...c]),
    sobrante: null,
    muestra: null,
    cambios: [],
    mesa: [],
    bazas: [],
    cantos: [],
    puedeCantar: false,
    esDesempate: false,
  };
  e.turno = sale;
  e.eventos = [];
  return e;
}

/** Puntos de cada uno en este momento; null para quien todavía no levantó nada. */
export function marcador(estado: Estado, previos: readonly number[] = []): (number | null)[] {
  const { bazas, cantos, cartas } = estado.mano;
  const completa = cartas.every((c) => c.length === 0);
  const ahora = contarPuntos(cartas.length, bazas, cantos, completa);
  return ahora.map((p, a) => (previos[a] === undefined ? p : previos[a] + (p ?? 0)));
}

/* "Zafá del medio": las dos últimas bazas de una mano de tres. */

export const PUNTOS_PREVIOS = [44, 52, 8];

export const jugadaInicial = (): Estado =>
  preparar(
    [
      ['oro-1', 'copa-4'],
      ['copa-11', 'basto-7'],
      ['copa-10', 'espada-5'],
    ],
    0,
  );

/** Qué prefiere tirar cada rival, si las reglas lo dejan. */
export const PREFIEREN: Record<number, Carta[]> = { 1: ['basto-7', 'copa-11'], 2: ['espada-5', 'copa-10'] };

/* La mano comentada: cuatro jugadores, diez bazas, todo decidido de antemano. */

const REPARTO: Carta[][] = [
  ['oro-2', 'copa-4', 'copa-5', 'copa-7', 'basto-2', 'basto-3', 'basto-4', 'basto-5', 'basto-6', 'copa-6'],
  ['oro-11', 'oro-1', 'copa-1', 'copa-12', 'espada-1', 'espada-4', 'copa-3', 'basto-10', 'espada-3', 'copa-10'],
  ['basto-12', 'basto-11', 'oro-5', 'oro-10', 'oro-4', 'espada-6', 'espada-10', 'basto-1', 'oro-12', 'copa-11'],
  ['oro-3', 'espada-5', 'espada-2', 'espada-7', 'copa-2', 'espada-12', 'oro-7', 'espada-11', 'basto-7', 'oro-6'],
];

/** Quién sale en cada baza y las cartas en el orden en que caen. */
const BAZAS: [sale: Asiento, cartas: Carta[]][] = [
  [1, ['copa-3', 'copa-11', 'copa-2', 'copa-4']],
  [1, ['espada-4', 'espada-10', 'espada-11', 'oro-2']],
  [0, ['basto-5', 'basto-10', 'basto-1', 'basto-7']],
  [2, ['oro-10', 'oro-3', 'basto-4', 'oro-1']],
  [1, ['oro-11', 'oro-12', 'oro-7', 'copa-6']],
  [2, ['oro-4', 'oro-6', 'basto-3', 'espada-3']],
  [3, ['espada-7', 'basto-2', 'espada-1', 'espada-6']],
  [1, ['copa-12', 'oro-5', 'espada-5', 'copa-7']],
  [2, ['basto-11', 'espada-2', 'basto-6', 'copa-10']],
  [2, ['basto-12', 'espada-12', 'copa-5', 'copa-1']],
];

export const JUGADAS: Jugada[] = BAZAS.flatMap(([sale, cartas], i) => {
  const tiradas = cartas.map((carta, k): Jugada => ({ tipo: 'jugar', jugador: (sale + k) % 4, carta }));
  // Después de ganar la tercera, Chela canta.
  return i === 2 ? [...tiradas, { tipo: 'cantar', jugador: 2, canto: 'veinte', palo: 'basto' } as Jugada] : tiradas;
});

export const manoComentada = (): Estado => preparar(REPARTO, 1);

export interface Momento {
  dice: string;
  /** Si hay que tocar una carta; si no, se sigue con un botón. */
  carta?: Carta;
}

/** Lo que dice Don Cacho antes de la jugada número `n`, si dice algo. */
export function momento(n: number): Momento | null {
  const jugada = JUGADAS[n];
  if (!jugada) return null;
  if (n === 0) return { dice: 'Con esto no peleés arriba. Hacete el distraído: vamos a sumar menos que todos.' };
  // Se comenta después del canto, con el cartel y los puntos ya a la vista.
  if (JUGADAS[n - 1]?.tipo === 'cantar') {
    return { dice: 'Rey y caballo del mismo palo: 20 puntos más. Chela va por arriba. Dejala, no es tu pelea.' };
  }
  if (jugada.tipo !== 'jugar' || jugada.jugador !== 0) return null;
  const dichos: Partial<Record<Carta, string>> = {
    'copa-4': 'Si tenés copa, tirás copa. Y si podés ganarle, estás obligado. Acá no llegás: tirá la más baja.',
    'oro-2':
      'No tenés espada, así que va tu triunfo y te llevás 5 puntos. Te la comiste, no había otra. Tranquilo: con 5 seguís siendo el que menos tiene.',
    'basto-3':
      'Beto va ganando y no había levantado nada: sin bazas no cuenta. Si entra con menos de 5, el del medio sos vos. Regalale el tres, que vale 10.',
    'copa-5': 'Última baza. Vale 10 más y vos no la querés. Por suerte te quedó una baja: tirala y silbá.',
  };
  const dice = dichos[jugada.carta];
  return dice ? { dice, carta: jugada.carta } : null;
}

export const avanzar = (estado: Estado, n: number): Estado => aplicar(estado, JUGADAS[n]!);
