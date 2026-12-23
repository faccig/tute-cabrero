/**
 * El servidor: un Durable Object de Cloudflare por mesa. Solo pasa mensajes, guarda
 * la sala y pone la alarma; todo lo que decide está en `src/red/sala.ts`.
 */
import { DurableObject } from 'cloudflare:workers';
import type { Pedido } from '../src/red/protocolo';
import { avisoPara, crearSala, desconectar, entrar, pedir, plazoDe, Rechazo, vencer, type Sala } from '../src/red/sala';
import { anotar, completar, type SalaAbierta } from '../src/red/vestibulo';

interface Env {
  MESAS: DurableObjectNamespace<Mesa>;
  VESTIBULO: DurableObjectNamespace<Vestibulo>;
}

const codigoAlAzar = (): string =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[n % 24]).join('');

/** La lista de salas abiertas. Hay uno solo. */
export class Vestibulo extends DurableObject<Env> {
  private async leer(): Promise<SalaAbierta[]> {
    return (await this.ctx.storage.get<SalaAbierta[]>('salas')) ?? [];
  }

  async listar(): Promise<SalaAbierta[]> {
    const antes = await this.leer();
    const salas = completar(antes, codigoAlAzar);
    if (JSON.stringify(salas) !== JSON.stringify(antes)) await this.ctx.storage.put('salas', salas);
    return salas;
  }

  /** Una mesa abierta cuenta cómo quedó. */
  async anotar(sala: SalaAbierta, abierta: boolean): Promise<void> {
    await this.ctx.storage.put('salas', completar(anotar(await this.leer(), sala, abierta), codigoAlAzar));
  }
}

const vestibulo = (env: Env) => env.VESTIBULO.get(env.VESTIBULO.idFromName('unico'));

/** Una mesa sin nadie se borra después de este tiempo. */
const VENCE = 6 * 60 * 60 * 1000;

const fichaDe = (ws: WebSocket): string | null => (ws.deserializeAttachment() as { ficha: string } | null)?.ficha ?? null;

export class Mesa extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // El latido se contesta solo, sin despertar al objeto (y sin gastar el plan).
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  override async fetch(pedido: Request): Promise<Response> {
    const par = new WebSocketPair();
    // El código queda pegado a la conexión: hace falta para hablar con la lista.
    this.ctx.acceptWebSocket(par[1], [new URL(pedido.url).pathname.slice(-4)]);
    return new Response(null, { status: 101, webSocket: par[0] });
  }

  override async webSocketMessage(ws: WebSocket, mensaje: string | ArrayBuffer): Promise<void> {
    const ahora = Date.now();
    let sala = await this.ctx.storage.get<Sala>('sala');
    try {
      if (typeof mensaje !== 'string' || mensaje.length > 2000) throw new Rechazo('invalido');
      const pedido = JSON.parse(mensaje) as Pedido;
      if (pedido.tipo === 'entrar') {
        const { ficha, nombre, crear } = pedido;
        if (typeof ficha !== 'string' || ficha.length < 16 || ficha.length > 64) throw new Rechazo('invalido');
        if (!sala) {
          if (crear) sala = crearSala(crear, ahora);
          else {
            // Sin `crear`, solo existe si es una de las salas abiertas de la lista.
            const codigo = this.ctx.getTags(ws)[0];
            const abierta = (await vestibulo(this.env).listar()).find((s) => s.codigo === codigo);
            if (!abierta) throw new Rechazo('no-existe');
            // Otra persona pudo haber entrado mientras se consultaba la lista.
            sala = (await this.ctx.storage.get<Sala>('sala')) ?? crearSala({ jugadores: abierta.jugadores, derrotas: 4 }, ahora, true);
          }
        } else if (crear && !sala.personas.some((p) => p.ficha === ficha)) {
          throw new Rechazo('codigo-ocupado');
        }
        entrar(sala, ficha, String(nombre), ahora);
        for (const otro of this.ctx.getWebSockets()) {
          if (otro !== ws && fichaDe(otro) === ficha) {
            otro.serializeAttachment(null);
            otro.close(4001, 'abierta en otro lado');
          }
        }
        ws.serializeAttachment({ ficha });
      } else {
        const ficha = fichaDe(ws);
        if (!sala || !ficha) throw new Rechazo('invalido');
        pedir(sala, ficha, pedido, ahora, crypto.getRandomValues(new Uint32Array(1))[0]!);
        if (pedido.tipo === 'salir') ws.serializeAttachment(null);
      }
    } catch (e) {
      if (!(e instanceof Rechazo)) console.error(e);
      ws.send(JSON.stringify({ tipo: 'error', motivo: e instanceof Rechazo ? e.motivo : 'invalido' }));
      // Si la lista quedó atrasada (sala llena o empezada), se corrige.
      if (sala?.publica) await this.informar(ws, sala, true);
      return;
    }
    await this.guardar(sala, ws);
  }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    await this.seFue(ws);
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    await this.seFue(ws);
  }

  override async alarm(): Promise<void> {
    const sala = await this.ctx.storage.get<Sala>('sala');
    if (!sala) return;
    if (this.ctx.getWebSockets().length === 0 && Date.now() >= sala.desde + VENCE) {
      await this.ctx.storage.deleteAll();
      return;
    }
    vencer(sala, Date.now());
    await this.guardar(sala, this.ctx.getWebSockets()[0]);
  }

  private async seFue(ws: WebSocket): Promise<void> {
    const ficha = fichaDe(ws);
    ws.serializeAttachment(null);
    const sala = await this.ctx.storage.get<Sala>('sala');
    if (!sala || !ficha) return;
    desconectar(sala, ficha, Date.now());
    await this.guardar(sala, ws);
  }

  /** Guarda, pone la alarma que corresponda y le manda a cada persona lo suyo. */
  private async guardar(sala: Sala | undefined, ws?: WebSocket): Promise<void> {
    if (!sala) return;
    const ahora = Date.now();
    await this.ctx.storage.put('sala', sala);
    await this.ctx.storage.setAlarm(plazoDe(sala) ?? Math.max(sala.desde + VENCE, ahora + 60_000));
    for (const ws of this.ctx.getWebSockets()) {
      const ficha = fichaDe(ws);
      const aviso = ficha && avisoPara(sala, ficha, ahora);
      if (aviso) ws.send(JSON.stringify(aviso));
    }
    if (sala.publica) await this.informar(ws, sala);
  }

  /** Le cuenta a la lista cómo está esta sala, solo si cambió. */
  private async informar(ws: WebSocket | undefined, sala: Sala, siempre = false): Promise<void> {
    // La alarma puede correr sin nadie conectado: por eso el código se guarda.
    const codigo = (ws && this.ctx.getTags(ws)[0]) ?? (await this.ctx.storage.get<string>('codigo'));
    if (!codigo) return;
    const resumen = { codigo, jugadores: sala.reglas.jugadores, personas: sala.personas.length };
    const abierta = sala.partida === null;
    const informe = JSON.stringify([resumen, abierta]);
    if (!siempre && informe === (await this.ctx.storage.get<string>('informe'))) return;
    await vestibulo(this.env).anotar(resumen, abierta);
    await this.ctx.storage.put({ codigo, informe });
  }
}

export default {
  async fetch(pedido: Request, env: Env): Promise<Response> {
    const ruta = new URL(pedido.url).pathname;
    if (ruta === '/salas') {
      // La página vive en otro dominio: hay que permitirle leer la lista.
      return Response.json({ salas: await vestibulo(env).listar() }, { headers: { 'Access-Control-Allow-Origin': '*' } });
    }
    const codigo = new URL(pedido.url).pathname.match(/^\/mesa\/([A-Z]{4})$/)?.[1];
    if (!codigo) return new Response('Servidor de Tute Cabrero', { status: 404 });
    if (pedido.headers.get('Upgrade') !== 'websocket') return new Response('Falta WebSocket', { status: 426 });
    return env.MESAS.get(env.MESAS.idFromName(codigo)).fetch(pedido);
  },
};
