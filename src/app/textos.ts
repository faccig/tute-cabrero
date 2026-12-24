import { createContext, useContext } from 'react';
import { numeroDe, paloDe, type Canto, type Carta, type MotivoDerrota, type OpcionDeCanto, type ResultadoMano } from '../motor';

/** Vos sos el asiento 0; los rivales, los que siguen hacia tu derecha. */
export const YO = 0;
/** Los nombres por asiento. En la mesa en línea vienen del servidor. */
export const Nombres = createContext<readonly string[]>(['Vos', 'Tito', 'Chela', 'Beto', 'Nora']);
export function useNombre(): (asiento: number) => string {
  const nombres = useContext(Nombres);
  return (asiento) => nombres[asiento]!;
}

const FIGURAS: Record<number, string> = { 1: 'As', 10: 'Sota', 11: 'Caballo', 12: 'Rey' };
export const nombreDeCarta = (c: Carta): string => `${FIGURAS[numeroDe(c)] ?? numeroDe(c)} de ${paloDe(c)}`;

export const nombreDeCanto = (c: Canto | OpcionDeCanto): string =>
  c.canto === 'tute'
    ? `Tute de ${c.de}`
    : c.canto === 'cuarenta'
      ? `Las cuarenta en ${c.palo}`
      : `Veinte en ${c.palo}`;

export const MOTIVOS: Record<MotivoDerrota, string> = {
  'menos-puntos': 'Pierde el que hizo menos puntos.',
  'del-medio': 'Pierden los del medio.',
  empate: 'Hubo empate.',
  capote: 'Capote: uno se llevó todas las bazas.',
  'capote-con-canto': 'Capote habiendo cantado: pierde el que lo hizo.',
  tute: '¡Tute! Pierden todos los demás.',
};

/** "Vos", "Tito y Chela", "Tito, Chela y Beto". */
export function lista(asientos: readonly number[], nombreDe: (asiento: number) => string): string {
  const n = asientos.map(nombreDe);
  return n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`;
}

/**
 * Por qué cada uno se salvó o perdió, en pocas palabras. No decide nada: lee el
 * resultado que ya calculó el motor.
 */
export function papelEnLaMano(
  { motivo, puntos, perdedores }: Pick<ResultadoMano, 'motivo' | 'puntos' | 'perdedores'>,
  asiento: number,
): string {
  const vos = asiento === YO;
  const propios = puntos[asiento] ?? null;
  const perdio = perdedores.includes(asiento);
  const noCuenta = vos ? 'no contás' : 'no cuenta';
  switch (motivo) {
    case 'tute':
      return perdio ? (vos ? 'perdés por el tute' : 'pierde por el tute') : vos ? 'cantaste tute' : 'cantó tute';
    case 'capote':
      return perdio ? 'sin bazas' : vos ? 'hiciste capote' : 'hizo capote';
    case 'capote-con-canto':
      return perdio ? 'capote con canto' : noCuenta;
  }
  if (propios === null) return noCuenta;
  if (motivo === 'empate') return 'empate';
  const todos = puntos.filter((p): p is number => p !== null);
  // Con solo dos en juego no hay "a menos" que salve: el de menos pierde.
  if (motivo === 'menos-puntos') return propios === Math.max(...todos) ? 'más puntos' : 'menos puntos';
  if (perdio) return 'del medio';
  const aMas = propios === Math.max(...todos);
  return `${vos ? 'ganaste' : 'ganó'} a ${aMas ? 'más' : 'menos'}`;
}
