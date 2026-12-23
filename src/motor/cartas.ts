/** Mazo español de 40 cartas. */

export const PALOS = ['oro', 'copa', 'espada', 'basto'] as const;
export type Palo = (typeof PALOS)[number];

/** De mayor a menor fuerza. 10 = sota, 11 = caballo, 12 = rey. */
export const NUMEROS_POR_FUERZA = [1, 3, 12, 11, 10, 7, 6, 5, 4, 2] as const;
export type Numero = (typeof NUMEROS_POR_FUERZA)[number];

/** Una carta es un texto `palo-numero`, por ejemplo `oro-1` o `copa-12`. */
export type Carta = `${Palo}-${Numero}`;

export const carta = (palo: Palo, numero: Numero): Carta => `${palo}-${numero}`;

export const paloDe = (c: Carta): Palo => c.slice(0, c.indexOf('-')) as Palo;

export const numeroDe = (c: Carta): Numero => Number(c.slice(c.indexOf('-') + 1)) as Numero;

/** Cuanto más grande, más fuerte (dentro de un mismo palo). */
export const fuerza = (c: Carta): number =>
  NUMEROS_POR_FUERZA.length - NUMEROS_POR_FUERZA.indexOf(numeroDe(c));

const PUNTOS: Partial<Record<Numero, number>> = { 1: 11, 3: 10, 12: 4, 11: 3, 10: 2 };
export const puntos = (c: Carta): number => PUNTOS[numeroDe(c)] ?? 0;

export const DIEZ_DE_ULTIMA = 10;

export const MAZO: readonly Carta[] = PALOS.flatMap((p) => NUMEROS_POR_FUERZA.map((n) => carta(p, n)));
