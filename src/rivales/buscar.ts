/** Prueba cada opción en muchos repartos posibles y se queda con la que mejor le va. */
import {
  aplicar,
  contarPuntos,
  fuerza,
  paloDe,
  puntos,
  type Asiento,
  type Carta,
  type Estado,
  type Jugada,
  type Vista,
} from '../motor';
import { jugadaRapida } from './politica';
import { sorteador, type Azar } from './suponer';

/** Cuánto le gusta a `yo` cómo terminó una mano. */
export function valorar(final: Estado, yo: Asiento): number {
  if (final.fase === 'fin-partido') return final.ganadores!.includes(yo) ? 3 : -3;

  const { perdedores, eliminados } = final.resultado!;
  const { activos } = final.mano;
  let valor = 0;
  for (const a of perdedores) {
    const afuera = eliminados.includes(a);
    if (a === yo) valor -= afuera ? 2.5 : 1;
    else valor += (afuera ? 1.6 : 1) / (activos.length - 1);
  }
  // Los puntos solo desempatan entre opciones que dan el mismo resultado.
  const totales = contarPuntos(final.reglas.jugadores, final.mano.bazas, final.mano.cantos, true);
  return valor + (totales[yo] ?? 0) * 0.0005;
}

function simular(mundo: Estado, jugada: Jugada, yo: Asiento, azar: Azar): number {
  let estado = aplicar(mundo, jugada);
  while (estado.fase === 'jugando') estado = aplicar(estado, jugadaRapida(estado, azar));
  return valorar(estado, yo);
}

/** Saca las cartas que dan lo mismo que otra: mismo palo, mismos puntos y sin ninguna viva en el medio. */
export function sinRepetidas(cartas: Carta[], vista: Vista): Carta[] {
  const { bazas, mesa, misCartas } = vista.mano;
  const jugadas = new Set(bazas.flatMap((b) => b.jugadas.map((j) => j.carta)));
  const enMesa = mesa.map((j) => j.carta);
  const ordenadas = [...cartas].sort((a, b) => paloDe(a).localeCompare(paloDe(b)) || fuerza(a) - fuerza(b));

  return ordenadas.filter((carta, i) => {
    const anterior = ordenadas[i - 1];
    if (!anterior || paloDe(anterior) !== paloDe(carta) || puntos(anterior) !== puntos(carta)) return true;
    const enElMedio = (c: Carta) =>
      paloDe(c) === paloDe(carta) && fuerza(c) > fuerza(anterior) && fuerza(c) < fuerza(carta);
    // Las de la mesa todavía cuentan para saber quién gana.
    if (enMesa.some(enElMedio)) return true;
    const hueco = fuerza(carta) - fuerza(anterior) - 1;
    const muertas = [...jugadas, ...misCartas].filter(enElMedio).length;
    return muertas < hueco;
  });
}

export interface Busqueda {
  /** Repartos posibles que se prueban por opción. */
  mundos: number;
  /** Corta antes si se pasa de este tiempo (celulares lentos). */
  tiempoMs: number;
  azar: Azar;
}

export function buscar(vista: Vista, opciones: Jugada[], { mundos, tiempoMs, azar }: Busqueda): Jugada {
  const sortear = sorteador(vista, azar);
  const sumas = opciones.map(() => 0);
  const limite = Date.now() + tiempoMs;
  for (let i = 0; i < mundos; i++) {
    const mundo = sortear();
    // Todas las opciones se prueban sobre el mismo reparto, para compararlas parejo.
    opciones.forEach((jugada, k) => (sumas[k]! += simular(mundo, jugada, vista.yo, azar)));
    if (i >= 20 && Date.now() > limite) break;
  }
  return opciones[sumas.indexOf(Math.max(...sumas))]!;
}
