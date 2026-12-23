/**
 * La lista de salas abiertas, sin nada de red. La regla: de 3, de 4 y de 5 siempre
 * hay una con lugar, y no se junta gente en dos salas iguales si alcanza con una.
 */
import type { CantidadJugadores } from '../motor';

export interface SalaAbierta {
  codigo: string;
  jugadores: CantidadJugadores;
  personas: number;
}

/** Actualiza o saca de la lista una sala (`abierta: false` si ya empezó). */
export function anotar(salas: SalaAbierta[], sala: SalaAbierta, abierta: boolean): SalaAbierta[] {
  const resto = salas.filter((s) => s.codigo !== sala.codigo);
  return abierta ? [...resto, sala] : resto;
}

/** Agrega las salas que faltan y saca las vacías que sobran. */
export function completar(salas: SalaAbierta[], codigoNuevo: () => string): SalaAbierta[] {
  return ([3, 4, 5] as const).flatMap((jugadores) => {
    const deEsas = salas.filter((s) => s.jugadores === jugadores);
    const conGente = deEsas.filter((s) => s.personas > 0);
    if (conGente.some((s) => s.personas < jugadores)) return conGente;
    const vacia = deEsas.find((s) => s.personas === 0) ?? { codigo: codigoNuevo(), jugadores, personas: 0 };
    return [...conGente, vacia];
  });
}
