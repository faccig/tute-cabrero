/** La conexión del navegador con una mesa: entra, y si se corta vuelve a entrar sola. */
import type { Reglas } from '../motor';
import type { Aviso, Pedido } from './protocolo';

export interface Conexion {
  mandar: (pedido: Pedido) => void;
  cerrar: () => void;
}

interface Opciones {
  /** Dirección del servidor, por ejemplo `wss://tute.ejemplo.workers.dev`. */
  servidor: string;
  codigo: string;
  ficha: string;
  nombre: string;
  crear?: Reglas;
  alAviso: (aviso: Aviso) => void;
  alCorte: (cortado: boolean) => void;
}

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

const azar = (largo: number, letras: string): string =>
  Array.from(crypto.getRandomValues(new Uint32Array(largo)), (n) => letras[n % letras.length]).join('');

export const codigoNuevo = (): string => azar(4, LETRAS);
export const fichaNueva = (): string => azar(24, LETRAS);

export function conectar({ servidor, codigo, ficha, nombre, crear, alAviso, alCorte }: Opciones): Conexion {
  let socket: WebSocket;
  let cerrada = false;
  let intentos = 0;
  let abrirMesa = crear;
  let reintento: ReturnType<typeof setTimeout>;
  let latido: ReturnType<typeof setInterval>;
  let sinRespuesta = 0;

  const abrir = () => {
    socket = new WebSocket(`${servidor}/mesa/${codigo}`);
    socket.onopen = () => {
      intentos = 0;
      sinRespuesta = 0;
      alCorte(false);
      socket.send(JSON.stringify({ tipo: 'entrar', ficha, nombre, crear: abrirMesa } satisfies Pedido));
      latido = setInterval(() => {
        // Dos latidos sin respuesta: la conexión murió sin avisar (pasa en el celular).
        if (++sinRespuesta > 2) socket.close();
        else socket.send('ping');
      }, 10_000);
    };
    socket.onmessage = (e: MessageEvent<string>) => {
      sinRespuesta = 0;
      if (e.data === 'pong') return;
      const aviso = JSON.parse(e.data) as Aviso;
      if (aviso.tipo !== 'error') abrirMesa = undefined;
      // Con estos errores no tiene sentido insistir.
      else if (aviso.motivo !== 'invalido') cerrar();
      alAviso(aviso);
    };
    socket.onclose = (e) => {
      clearInterval(latido);
      if (cerrada) return;
      // 4001: el mismo lugar se abrió en otra pestaña.
      if (e.code === 4001) return alCorte(true);
      alCorte(true);
      reintento = setTimeout(abrir, Math.min(500 * 2 ** intentos++, 8000));
    };
  };

  const cerrar = () => {
    cerrada = true;
    clearTimeout(reintento);
    clearInterval(latido);
    socket.close();
  };

  abrir();
  return {
    mandar: (pedido) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(pedido));
    },
    cerrar,
  };
}
