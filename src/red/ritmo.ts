/** Cuánto se deja a la vista lo que acaba de pasar. Lo usan la pantalla y el servidor. */
import type { Evento } from '../motor';

export const PAUSA_DE_BAZA = 2600;

export function pausaDe({ eventos }: { eventos: Evento[] }): number {
  const hay = (tipo: Evento['tipo']) => eventos.some((e) => e.tipo === tipo);
  if (hay('canto')) return 2000;
  if (hay('baza')) return PAUSA_DE_BAZA;
  if (hay('reparto')) return 900;
  return 0;
}
