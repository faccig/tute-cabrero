import { jugadaGanadora, cartasJugables } from './bazas';
import { cantosDisponibles } from './cantos';
import { contarPuntos, quienPierde, type Puntaje } from './puntaje';
import { repartir, siguiente } from './reparto';
import type {
  Asiento,
  Canto,
  Estado,
  Evento,
  Jugada,
  Mano,
  OpcionDeCanto,
  Reglas,
  ResultadoMano,
} from './tipos';

export class JugadaInvalida extends Error {
  override name = 'JugadaInvalida';
}

function eventosDeReparto(mano: Mano): Evento[] {
  return [
    { tipo: 'reparto', numero: mano.numero, mano: mano.mano, triunfo: mano.triunfo },
    ...mano.cambios.map((cambio): Evento => ({ tipo: 'cambio', cambio })),
  ];
}

/** Arranca un partido y reparte la primera mano. La semilla define todas las mezclas. */
export function crearPartido(reglas: Reglas, semilla: number): Estado {
  if (![3, 4, 5].includes(reglas.jugadores)) throw new Error('Se juega de 3 a 5 jugadores');
  if (![2, 3, 4].includes(reglas.derrotas)) throw new Error('Las derrotas para quedar afuera son 2, 3 o 4');
  const activos = Array.from({ length: reglas.jugadores }, (_, i) => i);
  const mano = repartir({
    asientos: reglas.jugadores,
    activos,
    semilla,
    numero: 1,
    manoAnterior: null,
    esDesempate: false,
  });
  return {
    reglas: { ...reglas },
    semilla,
    fase: 'jugando',
    jugadores: activos.map(() => ({ derrotas: 0, eliminado: false })),
    mano,
    turno: mano.mano,
    resultado: null,
    ganadores: null,
    eventos: eventosDeReparto(mano),
  };
}

/** Cartas que `jugador` puede tirar ahora (vacío si no le toca). */
export function cartasLegales(estado: Estado, jugador: Asiento) {
  if (estado.fase !== 'jugando' || estado.turno !== jugador) return [];
  return cartasJugables(estado.mano.cartas[jugador]!, estado.mano.mesa, estado.mano.triunfo);
}

/** Cantos que `jugador` puede hacer ahora. */
export function cantosLegales(estado: Estado, jugador: Asiento): OpcionDeCanto[] {
  const { mano } = estado;
  if (estado.fase !== 'jugando' || estado.turno !== jugador || !mano.puedeCantar) return [];
  return cantosDisponibles(mano.cartas[jugador]!, mano.triunfo, mano.cantos);
}

/** Todo lo que se puede hacer en este momento. Cantar es optativo: siempre se puede tirar. */
export function jugadasLegales(estado: Estado): Jugada[] {
  if (estado.fase === 'fin-mano') return [{ tipo: 'repartir' }];
  if (estado.turno === null) return [];
  const jugador = estado.turno;
  return [
    ...cantosLegales(estado, jugador).map((o): Jugada => ({ tipo: 'cantar', jugador, ...o })),
    ...cartasLegales(estado, jugador).map((carta): Jugada => ({ tipo: 'jugar', jugador, carta })),
  ];
}

/**
 * Copia solo lo que una jugada puede cambiar. Los rivales llaman a `aplicar`
 * miles de veces al simular, y clonar todo el estado es mucho más lento.
 */
function copiar(e: Estado): Estado {
  const { mano } = e;
  return {
    ...e,
    jugadores: e.jugadores.map((j) => ({ ...j })),
    mano: {
      ...mano,
      cartas: mano.cartas.map((c) => [...c]),
      mesa: [...mano.mesa],
      bazas: [...mano.bazas],
      cantos: [...mano.cantos],
    },
    eventos: [],
  };
}

/** Aplica una jugada y devuelve el estado nuevo. No modifica el que recibe. */
export function aplicar(estado: Estado, jugada: Jugada): Estado {
  const e = copiar(estado);

  if (jugada.tipo === 'repartir') return repartirSiguiente(e);

  if (e.fase !== 'jugando') throw new JugadaInvalida('La mano ya terminó');
  if (e.turno !== jugada.jugador) throw new JugadaInvalida('No es su turno');

  return jugada.tipo === 'cantar' ? cantar(e, jugada) : tirar(e, jugada);
}

function cantar(e: Estado, jugada: Jugada & { tipo: 'cantar' }): Estado {
  const opcion = cantosLegales(e, jugada.jugador).find((o) =>
    o.canto === 'tute'
      ? jugada.canto === 'tute' && jugada.de === o.de
      : jugada.canto === o.canto && jugada.palo === o.palo,
  );
  if (!opcion) throw new JugadaInvalida('No puede cantar eso ahora');

  const canto: Canto = { ...opcion, jugador: jugada.jugador };
  e.mano.cantos.push(canto);
  e.mano.puedeCantar = false;
  e.eventos.push({ tipo: 'canto', canto });

  if (canto.canto === 'tute') {
    return terminarMano(e, {
      puntos: contarPuntos(e.reglas.jugadores, e.mano.bazas, e.mano.cantos, false),
      perdedores: e.mano.activos.filter((a) => a !== jugada.jugador),
      motivo: 'tute',
    });
  }
  return e;
}

function tirar(e: Estado, jugada: Jugada & { tipo: 'jugar' }): Estado {
  const { mano } = e;
  const { jugador, carta } = jugada;
  if (!cartasLegales(e, jugador).includes(carta)) throw new JugadaInvalida(`No puede tirar ${carta}`);

  const enMano = mano.cartas[jugador]!;
  enMano.splice(enMano.indexOf(carta), 1);
  mano.mesa.push({ jugador, carta });
  mano.puedeCantar = false;
  e.eventos.push({ tipo: 'carta', jugador, carta });

  if (mano.mesa.length < mano.activos.length) {
    e.turno = siguiente(mano.activos, jugador);
    return e;
  }

  const ganador = jugadaGanadora(mano.mesa, mano.triunfo).jugador;
  const baza = { jugadas: mano.mesa, ganador };
  mano.bazas.push(baza);
  mano.mesa = [];
  e.eventos.push({ tipo: 'baza', baza });

  if (mano.cartas[ganador]!.length > 0) {
    e.turno = ganador;
    mano.puedeCantar = true;
    return e;
  }

  const totales = contarPuntos(e.reglas.jugadores, mano.bazas, mano.cantos, true);
  return terminarMano(e, { puntos: totales, ...quienPierde(mano.activos, totales, mano.cantos) });
}

function terminarMano(e: Estado, puntaje: Puntaje): Estado {
  const { activos, esDesempate } = e.mano;
  const limite = e.reglas.derrotas;
  const siguen = activos.filter((a) => !puntaje.perdedores.includes(a));
  let eliminados: Asiento[];
  let vaADesempate = false;

  if (esDesempate) {
    // En el desempate, el que pierde queda afuera; si pierden todos, se repite.
    if (siguen.length === 0) {
      eliminados = [];
      vaADesempate = true;
    } else {
      eliminados = [...puntaje.perdedores];
    }
  } else {
    for (const a of puntaje.perdedores) e.jugadores[a]!.derrotas += 1;
    eliminados = puntaje.perdedores.filter((a) => e.jugadores[a]!.derrotas >= limite);
    if (eliminados.length === activos.length) {
      eliminados = [];
      vaADesempate = true;
    }
  }

  for (const a of eliminados) e.jugadores[a] = { derrotas: limite, eliminado: true };
  // Los que se salvan del desempate quedan a una derrota de irse.
  if (esDesempate && !vaADesempate) for (const a of siguen) e.jugadores[a]!.derrotas = limite - 1;

  const resultado: ResultadoMano = { ...puntaje, eliminados, vaADesempate };
  e.resultado = resultado;
  e.turno = null;
  e.mano.puedeCantar = false;
  e.eventos.push({ tipo: 'fin-mano', resultado });

  const quedan = e.jugadores.flatMap((j, a) => (j.eliminado ? [] : [a]));
  if (!vaADesempate && quedan.length < 3) {
    e.fase = 'fin-partido';
    e.ganadores = quedan;
    e.eventos.push({ tipo: 'fin-partido', ganadores: quedan });
  } else {
    e.fase = 'fin-mano';
  }
  return e;
}

function repartirSiguiente(e: Estado): Estado {
  if (e.fase !== 'fin-mano') throw new JugadaInvalida('Todavía no se puede repartir');
  const mano = repartir({
    asientos: e.reglas.jugadores,
    activos: e.jugadores.flatMap((j, a) => (j.eliminado ? [] : [a])),
    semilla: e.semilla,
    numero: e.mano.numero + 1,
    manoAnterior: e.mano.mano,
    esDesempate: e.resultado!.vaADesempate,
  });
  e.mano = mano;
  e.fase = 'jugando';
  e.turno = mano.mano;
  e.resultado = null;
  e.eventos = eventosDeReparto(mano);
  return e;
}
