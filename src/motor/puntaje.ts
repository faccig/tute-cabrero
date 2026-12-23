import { puntosDeCanto } from './cantos';
import { DIEZ_DE_ULTIMA, puntos } from './cartas';
import type { Asiento, Baza, Canto, MotivoDerrota } from './tipos';

export interface Puntaje {
  puntos: (number | null)[];
  perdedores: Asiento[];
  motivo: MotivoDerrota;
}

/** Puntos de cada asiento; null para quien no hizo ninguna baza. */
export function contarPuntos(
  asientos: number,
  bazas: readonly Baza[],
  cantos: readonly Canto[],
  manoCompleta: boolean,
): (number | null)[] {
  const total: (number | null)[] = Array.from({ length: asientos }, () => null);
  bazas.forEach((b, i) => {
    const ultima = manoCompleta && i === bazas.length - 1 ? DIEZ_DE_ULTIMA : 0;
    total[b.ganador] = (total[b.ganador] ?? 0) + ultima + b.jugadas.reduce((s, j) => s + puntos(j.carta), 0);
  });
  for (const c of cantos) total[c.jugador] = (total[c.jugador] ?? 0) + puntosDeCanto(c);
  return total;
}

/** Quién pierde una mano jugada hasta el final (el tute se resuelve aparte). */
export function quienPierde(
  activos: readonly Asiento[],
  totales: readonly (number | null)[],
  cantos: readonly Canto[],
): { perdedores: Asiento[]; motivo: MotivoDerrota } {
  const conBazas = activos.filter((a) => totales[a] !== null);

  if (conBazas.length === 1) {
    const capote = conBazas[0]!;
    return cantos.some((c) => c.jugador === capote)
      ? { perdedores: [capote], motivo: 'capote-con-canto' }
      : { perdedores: activos.filter((a) => a !== capote), motivo: 'capote' };
  }

  const valores = conBazas.map((a) => totales[a]!);
  const max = Math.max(...valores);
  const min = Math.min(...valores);
  const delMedio = conBazas.filter((a) => totales[a]! > min && totales[a]! < max);
  if (delMedio.length > 0) return { perdedores: delMedio, motivo: 'del-medio' };

  if (conBazas.length === 2 && max !== min) {
    return { perdedores: conBazas.filter((a) => totales[a] === min), motivo: 'menos-puntos' };
  }
  return { perdedores: conBazas, motivo: 'empate' };
}
