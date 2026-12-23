import { createContext, useContext } from 'react';
import { numeroDe, paloDe, type Canto, type Carta, type MotivoDerrota, type OpcionDeCanto } from '../motor';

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
