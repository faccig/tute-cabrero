/**
 * Una mesa en línea, sin nada de red: quién está sentado, la partida y los relojes.
 * El servidor solo le pasa lo que llega y la hora, así se puede probar entera con Vitest.
 */
import { aplicar, crearPartido, JugadaInvalida, vistaDe, type Estado, type Reglas } from '../motor';
import { elegirJugada } from '../rivales';
import { nombrePublico } from './nombres';
import type { Aviso, Lugar, Motivo, Pedido } from './protocolo';
import { pausaDe } from './ritmo';
import { rotarVista } from './rotar';

/** Milisegundos. */
export const TIEMPOS = {
  /** Lo que tarda el sistema en jugar. */
  pensar: 900,
  /** Turno de una persona conectada; después juega el sistema esa carta. */
  turno: 60_000,
  /** Espera a alguien que se desconectó antes de que el sistema juegue por esa persona. */
  reconexion: 30_000,
  /** Se reparte solo si alguien no toca "Repartir". */
  finDeMano: 20_000,
  /** Cuenta regresiva en una sala abierta con más de una persona. */
  arranque: 5_000,
  /** Desde que alguien pide revancha: después arranca aunque falte que conteste alguien. */
  revancha: 30_000,
};

const NOMBRES_SISTEMA = ['Tito', 'Chela', 'Beto', 'Nora', 'Pocho'];

export interface Persona {
  /** Secreto que guarda su navegador para recuperar el lugar. No se le manda a nadie. */
  ficha: string;
  nombre: string;
  /** null: conectada. Si no, desde cuándo falta. */
  ausenteDesde: number | null;
  /** Para la mano siguiente o, terminado el partido, para la revancha. */
  listo: boolean;
  /** Tocó "Salir de la mesa": no entra en la revancha. */
  seFue?: boolean;
}

export interface Sala {
  reglas: Reglas;
  /** En la partida, el índice es el asiento. La primera persona que queda es la anfitriona. */
  personas: Persona[];
  partida: Estado | null;
  /** Cuándo fue el último cambio de la partida: de ahí corren los relojes. */
  desde: number;
  /** Sala abierta: figura en la lista, entra cualquiera y cualquiera empieza. */
  publica: boolean;
  /** Cuenta regresiva en marcha. La semilla no se le manda a nadie. */
  arranca?: { a: number; semilla: number } | null;
  /** Cuántos partidos se jugaron en esta mesa, contando el actual. */
  numero?: number;
  /** Alguien pidió revancha: desde cuándo, y la semilla del partido que viene. */
  revancha?: { desde: number; semilla: number } | null;
}

export class Rechazo extends Error {
  constructor(readonly motivo: Motivo) {
    super(motivo);
  }
}

export function crearSala(reglas: Reglas, ahora: number, publica = false): Sala {
  // Se valida acá lo que llega de afuera, con las mismas reglas del motor.
  try {
    crearPartido(reglas, 0);
  } catch {
    throw new Rechazo('invalido');
  }
  return { reglas: { jugadores: reglas.jugadores, derrotas: reglas.derrotas }, personas: [], partida: null, desde: ahora, publica };
}

function limpiarNombre(nombre: string, usados: string[]): string {
  const base = String(nombre).replace(/\s+/g, ' ').trim().slice(0, 12) || 'Jugador';
  let final = base;
  for (let n = 2; usados.includes(final) || final === 'Vos'; n++) final = `${base} ${n}`;
  return final;
}

export function entrar(sala: Sala, ficha: string, nombre: string, ahora: number): void {
  const estabaVacia = !sala.personas.some((p) => p.ausenteDesde === null);
  const conocida = sala.personas.find((p) => p.ficha === ficha);
  if (conocida) {
    conocida.ausenteDesde = null;
    conocida.seFue = false;
  } else {
    if (sala.partida) throw new Rechazo('empezada');
    if (sala.personas.length >= sala.reglas.jugadores) throw new Rechazo('llena');
    const usados = sala.personas.map((p) => p.nombre);
    sala.personas.push({ ficha, nombre: limpiarNombre(sala.publica ? nombrePublico(nombre) : nombre, usados), ausenteDesde: null, listo: false });
  }
  // Con todos afuera los relojes estaban parados: arrancan de nuevo.
  if (estabaVacia) sala.desde = ahora;
}

export function desconectar(sala: Sala, ficha: string, ahora: number): void {
  const persona = sala.personas.find((p) => p.ficha === ficha);
  if (persona) persona.ausenteDesde ??= ahora;
  repartirSiEstanListos(sala, ahora);
  revanchaSiEstanListos(sala, ahora);
}

/** Nombres en orden de asiento: las personas y, en los lugares que sobran, el sistema. */
function lugaresDe(sala: Sala): Lugar[] {
  const usados = sala.personas.map((p) => p.nombre);
  const libres = NOMBRES_SISTEMA.filter((n) => !usados.includes(n));
  return Array.from({ length: sala.reglas.jugadores }, (_, i) => {
    const p = sala.personas[i];
    return p
      ? { nombre: p.nombre, sistema: false, conectado: p.ausenteDesde === null }
      : { nombre: libres[i - sala.personas.length]!, sistema: true, conectado: true };
  });
}

/** Las personas que siguen en la partida. */
const enJuego = (sala: Sala): Persona[] =>
  sala.personas.filter((_, asiento) => !sala.partida!.jugadores[asiento]!.eliminado);

/**
 * Se puede pedir revancha: terminó el partido, o quedaron afuera todas las personas
 * (ahí la mesa no sigue jugando sola).
 */
const terminado = (sala: Sala): boolean =>
  !!sala.partida && (sala.partida.fase === 'fin-partido' || enJuego(sala).length === 0);

/** El partido nuevo, con la misma gente. Quien se fue a propósito libera el lugar. */
function darRevancha(sala: Sala, ahora: number): void {
  const { semilla } = sala.revancha!;
  sala.revancha = null;
  sala.personas = sala.personas.filter((p) => !p.seFue);
  sala.numero = (sala.numero ?? 1) + 1;
  avanzar(sala, crearPartido(sala.reglas, semilla), ahora);
}

/** Arranca sin esperar el reloj si ya la pidieron todas las personas conectadas. */
function revanchaSiEstanListos(sala: Sala, ahora: number): void {
  if (!sala.revancha || !terminado(sala)) return;
  const presentes = sala.personas.filter((p) => p.ausenteDesde === null);
  if (presentes.length > 0 && presentes.every((p) => p.listo)) darRevancha(sala, ahora);
}

function avanzar(sala: Sala, estado: Estado, ahora: number): void {
  sala.partida = estado;
  sala.desde = ahora;
  for (const p of sala.personas) p.listo = false;
}

function repartirSiEstanListos(sala: Sala, ahora: number): void {
  if (sala.partida?.fase !== 'fin-mano') return;
  const presentes = enJuego(sala).filter((p) => p.ausenteDesde === null);
  if (presentes.length > 0 && presentes.every((p) => p.listo)) {
    avanzar(sala, aplicar(sala.partida, { tipo: 'repartir' }), ahora);
  }
}

function comenzar(sala: Sala, semilla: number, ahora: number): void {
  sala.arranca = null;
  sala.numero = 1;
  avanzar(sala, crearPartido(sala.reglas, semilla), ahora);
}

const presentes = (sala: Sala): number => sala.personas.filter((p) => p.ausenteDesde === null).length;

/** Un pedido de alguien que ya entró. `semilla` solo se usa al empezar y al pedir revancha. */
export function pedir(sala: Sala, ficha: string, pedido: Pedido, ahora: number, semilla: number): void {
  const asiento = sala.personas.findIndex((p) => p.ficha === ficha);
  const persona = sala.personas[asiento];
  if (!persona) throw new Rechazo('invalido');
  const anfitrion = asiento === 0;

  switch (pedido.tipo) {
    case 'empezar':
      if (sala.partida || (!sala.publica && !anfitrion)) throw new Rechazo('invalido');
      // En una sala abierta con más gente, nadie arranca de sorpresa.
      if (sala.publica && presentes(sala) > 1) sala.arranca ??= { a: ahora + TIEMPOS.arranque, semilla };
      else comenzar(sala, semilla, ahora);
      return;
    case 'jugada': {
      const { partida } = sala;
      if (!partida || pedido.jugada?.tipo === 'repartir') throw new Rechazo('invalido');
      try {
        // El asiento lo pone el servidor: nadie juega por otro.
        avanzar(sala, aplicar(partida, { ...pedido.jugada, jugador: asiento }), ahora);
      } catch (e) {
        if (e instanceof JugadaInvalida) throw new Rechazo('invalido');
        throw e;
      }
      return;
    }
    case 'seguir':
      persona.listo = true;
      repartirSiEstanListos(sala, ahora);
      return;
    case 'revancha':
      if (!terminado(sala)) throw new Rechazo('invalido');
      persona.listo = true;
      sala.revancha ??= { desde: ahora, semilla };
      revanchaSiEstanListos(sala, ahora);
      return;
    case 'salir':
      // Antes de empezar libera el lugar; con la partida empezada queda para el sistema.
      if (sala.partida) {
        persona.seFue = true;
        persona.ausenteDesde ??= ahora - TIEMPOS.reconexion;
        repartirSiEstanListos(sala, ahora);
        revanchaSiEstanListos(sala, ahora);
      } else {
        sala.personas.splice(asiento, 1);
        if (sala.personas.length === 0) sala.arranca = null;
      }
      return;
    default:
      throw new Rechazo('invalido');
  }
}

/** A qué hora le toca actuar solo al servidor; null si hay que esperar a alguien. */
export function plazoDe(sala: Sala): number | null {
  const { partida } = sala;
  if (!partida) {
    // Antes de empezar: la cuenta regresiva y, en las salas abiertas, quien no vuelve deja el lugar.
    const plazos = sala.publica
      ? sala.personas.flatMap((p) => (p.ausenteDesde === null ? [] : [p.ausenteDesde + TIEMPOS.reconexion]))
      : [];
    if (sala.arranca && presentes(sala) > 0) plazos.push(sala.arranca.a);
    return plazos.length ? Math.min(...plazos) : null;
  }
  // Sin nadie mirando la mesa queda quieta.
  if (!sala.personas.some((p) => p.ausenteDesde === null)) return null;
  if (terminado(sala)) return sala.revancha ? sala.revancha.desde + TIEMPOS.revancha : null;
  const listo = sala.desde + pausaDe(partida);
  if (partida.fase === 'fin-mano') return listo + TIEMPOS.finDeMano;
  const persona = sala.personas[partida.turno!];
  if (!persona) return listo + TIEMPOS.pensar;
  if (persona.ausenteDesde === null) return listo + TIEMPOS.turno;
  return Math.max(persona.ausenteDesde + TIEMPOS.reconexion, listo + TIEMPOS.pensar);
}

/** Juega el sistema si se cumplió el plazo. */
export function vencer(sala: Sala, ahora: number, mundos = 120): boolean {
  const plazo = plazoDe(sala);
  if (plazo === null || ahora < plazo) return false;
  if (!sala.partida) {
    if (sala.publica) {
      sala.personas = sala.personas.filter((p) => p.ausenteDesde === null || ahora < p.ausenteDesde + TIEMPOS.reconexion);
    }
    if (presentes(sala) === 0) sala.arranca = null;
    else if (sala.arranca && ahora >= sala.arranca.a) comenzar(sala, sala.arranca.semilla, ahora);
    return true;
  }
  const partida = sala.partida;
  if (terminado(sala)) {
    darRevancha(sala, ahora);
    return true;
  }
  const jugada =
    partida.fase === 'fin-mano'
      ? ({ tipo: 'repartir' } as const)
      : elegirJugada(vistaDe(partida, partida.turno!), { mundos });
  avanzar(sala, aplicar(partida, jugada), ahora);
  return true;
}

/** Lo que hay que mandarle a una persona: nunca las cartas ajenas. */
export function avisoPara(sala: Sala, ficha: string, ahora: number): Aviso | null {
  const yo = sala.personas.findIndex((p) => p.ficha === ficha);
  if (yo < 0) return null;
  const lugares = lugaresDe(sala);
  const anfitrion = yo === 0;
  if (!sala.partida) {
    return {
      tipo: 'sala',
      reglas: sala.reglas,
      // En una mesa privada, solo quienes llegaron; en una sala abierta, todos los lugares.
      lugares: sala.publica ? lugares : lugares.slice(0, sala.personas.length),
      anfitrion,
      publica: sala.publica,
      arranca: sala.arranca ? Math.max(0, sala.arranca.a - ahora) : null,
    };
  }
  const plazo = plazoDe(sala);
  return {
    tipo: 'partida',
    vista: rotarVista(vistaDe(sala.partida, yo)),
    lugares: [...lugares.slice(yo), ...lugares.slice(0, yo)],
    anfitrion,
    quedan: plazo === null ? null : Math.max(0, plazo - ahora),
    numero: sala.numero ?? 1,
    // Con el orden de `lugares`: quién ya pidió revancha.
    ...(terminado(sala) && {
      revancha: lugares.map((_, i) => sala.personas[(yo + i) % lugares.length]?.listo === true),
    }),
  };
}
