import { mezclar } from './azar';
import { carta, fuerza, MAZO, numeroDe, paloDe, type Carta } from './cartas';
import type { Asiento, Cambio, Mano } from './tipos';

/** El siguiente asiento de `activos` después de `desde` (que puede ya no estar activo). */
export function siguiente(activos: readonly Asiento[], desde: Asiento): Asiento {
  return activos.find((a) => a > desde) ?? activos[0]!;
}

function anterior(activos: readonly Asiento[], desde: Asiento): Asiento {
  return [...activos].reverse().find((a) => a < desde) ?? activos[activos.length - 1]!;
}

export interface DatosDeReparto {
  asientos: number;
  activos: Asiento[];
  semilla: number;
  numero: number;
  /** Quién fue mano en la anterior; null en la primera mano del partido. */
  manoAnterior: Asiento | null;
  esDesempate: boolean;
}

export function repartir(datos: DatosDeReparto): Mano {
  return repartirMazo(mezclar(MAZO, datos.semilla, datos.numero), datos);
}

/**
 * Reparte un mazo ya mezclado. Las cartas salen de a una, empezando por el mano,
 * así que la última le toca al repartidor; con tres, sobra la última del mazo.
 */
export function repartirMazo(mazo: readonly Carta[], datos: DatosDeReparto): Mano {
  const { asientos, activos, numero, manoAnterior, esDesempate } = datos;
  const primera = manoAnterior === null;
  const n = activos.length;
  const porJugador = Math.floor(mazo.length / n);
  const aRepartir = porJugador * n;

  // En la primera mano el mano sale de las cartas, así que se reparte por asiento.
  let mano = primera ? activos[0]! : siguiente(activos, manoAnterior);
  const cartas: Carta[][] = Array.from({ length: asientos }, () => []);
  let turno = mano;
  for (let i = 0; i < aRepartir; i++) {
    cartas[turno]!.push(mazo[i]!);
    turno = siguiente(activos, turno);
  }
  const sobra = mazo[aRepartir] ?? null;

  if (primera) {
    const tiene = (c: Carta) => activos.find((a) => cartas[a]!.includes(c));
    mano = tiene('oro-2') ?? tiene('oro-4')!;
  }
  const repartidor = anterior(activos, mano);

  let triunfo = paloDe('oro-1');
  let muestra: Mano['muestra'] = null;
  if (!primera) {
    if (sobra) triunfo = paloDe(sobra);
    else {
      const ultima = mazo[aRepartir - 1]!;
      triunfo = paloDe(ultima);
      muestra = { jugador: repartidor, carta: ultima };
    }
  }

  let sobrante: Mano['sobrante'] = null;
  let cambios: Cambio[] = [];
  if (sobra) {
    const hecho = cambiarSobrante(cartas, activos, sobra, primera);
    cambios = hecho.cambios;
    // En la primera mano la que sobra está boca abajo, salvo que quede el 2 de oro.
    sobrante = { carta: hecho.sobrante, visible: !primera || hecho.sobrante === 'oro-2' };
  }

  return {
    numero,
    activos: [...activos],
    repartidor,
    mano,
    triunfo,
    cartas,
    sobrante,
    muestra,
    cambios,
    mesa: [],
    bazas: [],
    cantos: [],
    puedeCantar: false,
    esDesempate,
  };
}

/** Cambia la carta que sobra (modifica `cartas`) y devuelve la que queda afuera. */
function cambiarSobrante(
  cartas: Carta[][],
  activos: readonly Asiento[],
  sobra: Carta,
  primera: boolean,
): { sobrante: Carta; cambios: Cambio[] } {
  const cambios: Cambio[] = [];
  let sobrante = sobra;

  const cambiar = (entrega: Carta) => {
    const jugador = activos.find((a) => cartas[a]!.includes(entrega));
    if (jugador === undefined) return;
    const mano = cartas[jugador]!;
    mano[mano.indexOf(entrega)] = sobrante;
    cambios.push({ jugador, entrega, recibe: sobrante });
    sobrante = entrega;
  };

  if (primera) {
    if (sobra !== 'oro-2') cambiar('oro-2');
    return { sobrante, cambios };
  }

  const palo = paloDe(sobra);
  const siete = carta(palo, 7);
  const dos = carta(palo, 2);
  if (fuerza(sobra) > fuerza(siete)) {
    cambiar(siete);
    cambiar(dos);
  } else if ([7, 6, 5].includes(numeroDe(sobra))) {
    cambiar(dos);
  }
  return { sobrante, cambios };
}
