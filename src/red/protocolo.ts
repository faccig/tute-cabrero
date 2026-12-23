/** Lo que se mandan el navegador y el servidor. */
import type { Jugada, Reglas, Vista } from '../motor';

export interface Lugar {
  nombre: string;
  /** Lo maneja el sistema. */
  sistema: boolean;
  conectado: boolean;
}

export type Pedido =
  /** Primer mensaje de cada conexión. `crear` abre la mesa con esas reglas. */
  | { tipo: 'entrar'; ficha: string; nombre: string; crear?: Reglas }
  | { tipo: 'empezar' }
  | { tipo: 'jugada'; jugada: Jugada }
  /** Listo para la mano siguiente. */
  | { tipo: 'seguir' }
  | { tipo: 'revancha' }
  | { tipo: 'salir' };

export type Motivo = 'no-existe' | 'codigo-ocupado' | 'llena' | 'empezada' | 'invalido';

export type Aviso =
  /** `arranca`: milisegundos de cuenta regresiva (null si no empezó la cuenta). */
  | { tipo: 'sala'; reglas: Reglas; lugares: Lugar[]; anfitrion: boolean; publica: boolean; arranca: number | null }
  /**
   * La mesa vista desde tu lugar: vos sos siempre el asiento 0.
   * `quedan`: milisegundos hasta que el sistema juegue solo (null si no corre el reloj).
   * `numero`: cuál partido de la mesa es.
   * `revancha`: solo si se puede pedir; quién ya la pidió, en el orden de `lugares`.
   */
  | {
      tipo: 'partida';
      vista: Vista;
      lugares: Lugar[];
      anfitrion: boolean;
      quedan: number | null;
      numero: number;
      revancha?: boolean[];
    }
  | { tipo: 'error'; motivo: Motivo };
