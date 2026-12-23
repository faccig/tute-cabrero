/**
 * El servidor: un Durable Object de Cloudflare por mesa. Solo pasa mensajes, guarda
 * la sala y pone la alarma; todo lo que decide está en `src/red/sala.ts`.
 */
import { DurableObject } from 'cloudflare:workers';
import type { Pedido } from '../src/red/protocolo';
import { avisoPara, crearSala, desconectar, entrar, pedir, plazoDe, Rechazo, vencer, type Sala } from '../src/red/sala';

interface Env {
  MESAS: DurableObjectNamespace<Mesa>;
}

/** Una mesa sin nadie se borra después de este tiempo. */
const VENCE = 6 * 60 * 60 * 1000;

const fichaDe = (ws: WebSocket): string | null => (ws.deserializeAttachment() as { ficha: string } | null)?.ficha ?? null;

export class Mesa extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // El latido se contesta solo, sin despertar al objeto (y sin gastar el plan).
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  override async fetch(): Promise<Response> {
    const par = new WebSocketPair();
    this.ctx.acceptWebSocket(par[1]);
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
          if (!crear) throw new Rechazo('no-existe');
          sala = crearSala(crear, ahora);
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
      return;
    }
    await this.guardar(sala);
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
    await this.guardar(sala);
  }

  private async seFue(ws: WebSocket): Promise<void> {
    const ficha = fichaDe(ws);
    ws.serializeAttachment(null);
    const sala = await this.ctx.storage.get<Sala>('sala');
    if (!sala || !ficha) return;
    desconectar(sala, ficha, Date.now());
    await this.guardar(sala);
  }

  /** Guarda, pone la alarma que corresponda y le manda a cada persona lo suyo. */
  private async guardar(sala: Sala | undefined): Promise<void> {
    if (!sala) return;
    const ahora = Date.now();
    await this.ctx.storage.put('sala', sala);
    await this.ctx.storage.setAlarm(plazoDe(sala) ?? Math.max(sala.desde + VENCE, ahora + 60_000));
    for (const ws of this.ctx.getWebSockets()) {
      const ficha = fichaDe(ws);
      const aviso = ficha && avisoPara(sala, ficha, ahora);
      if (aviso) ws.send(JSON.stringify(aviso));
    }
  }
}

export default {
  async fetch(pedido: Request, env: Env): Promise<Response> {
    const codigo = new URL(pedido.url).pathname.match(/^\/mesa\/([A-Z]{4})$/)?.[1];
    if (!codigo) return new Response('Servidor de Tute Cabrero', { status: 404 });
    if (pedido.headers.get('Upgrade') !== 'websocket') return new Response('Falta WebSocket', { status: 426 });
    return env.MESAS.get(env.MESAS.idFromName(codigo)).fetch(pedido);
  },
};
