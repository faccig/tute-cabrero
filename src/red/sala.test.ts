import { describe, expect, it } from 'vitest';
import { jugadasLegales, type Reglas } from '../motor';
import type { Pedido } from './protocolo';
import { avisoPara, crearSala, desconectar, entrar, pedir, plazoDe, Rechazo, TIEMPOS, vencer, type Sala } from './sala';

const cuatro: Reglas = { jugadores: 4, derrotas: 2 };

function mesa(nombres = ['Gustavo', 'Ana'], reglas = cuatro): Sala {
  const sala = crearSala(reglas, 0);
  nombres.forEach((n, i) => entrar(sala, `f${i}`, n, 0));
  return sala;
}

const partida = (sala: Sala, ficha: string) => {
  const aviso = avisoPara(sala, ficha, 0);
  if (aviso?.tipo !== 'partida') throw new Error('No hay partida');
  return aviso;
};

/** Juega hasta el final: las personas tiran la primera carta legal y el sistema, a su plazo. */
function jugarTodo(sala: Sala): void {
  let ahora = 0;
  for (let i = 0; i < 3000 && sala.partida!.fase !== 'fin-partido'; i++) {
    const { turno, fase } = sala.partida!;
    if (fase === 'jugando' && sala.personas[turno!]) {
      const jugada = jugadasLegales(sala.partida!).at(-1)!;
      pedir(sala, sala.personas[turno!]!.ficha, { tipo: 'jugada', jugada }, ahora, 0);
    } else {
      const plazo = plazoDe(sala);
      if (plazo === null) return;
      ahora = plazo;
      expect(vencer(sala, ahora, 3)).toBe(true);
    }
  }
}

describe('sala de espera', () => {
  it('completa con el sistema los lugares vacíos al empezar', () => {
    for (const jugadores of [3, 4, 5] as const) {
      const sala = mesa(['Gustavo'], { jugadores, derrotas: 2 });
      pedir(sala, 'f0', { tipo: 'empezar' }, 0, 7);
      const { lugares } = partida(sala, 'f0');
      expect(lugares).toHaveLength(jugadores);
      expect(lugares.filter((l) => l.sistema)).toHaveLength(jugadores - 1);
    }
  });

  it('solo la persona anfitriona empieza, y después no entra nadie nuevo', () => {
    const sala = mesa();
    expect(() => pedir(sala, 'f1', { tipo: 'empezar' }, 0, 1)).toThrow(Rechazo);
    pedir(sala, 'f0', { tipo: 'empezar' }, 0, 1);
    expect(() => entrar(sala, 'otra', 'Tarde', 0)).toThrow('empezada');
  });

  it('no admite más personas que lugares y no repite nombres', () => {
    const sala = mesa(['Ana', 'Ana', 'Vos']);
    expect(sala.personas.map((p) => p.nombre)).toEqual(['Ana', 'Ana 2', 'Vos 2']);
    entrar(sala, 'f3', 'Tito', 0);
    expect(() => entrar(sala, 'f4', 'Luis', 0)).toThrow('llena');
  });
});

describe('partida', () => {
  it('cada persona se ve en el asiento 0 y solo con sus cartas', () => {
    const sala = mesa();
    pedir(sala, 'f0', { tipo: 'empezar' }, 0, 3);
    const ana = partida(sala, 'f1');
    expect(ana.lugares[0]!.nombre).toBe('Ana');
    expect(ana.lugares[3]!.nombre).toBe('Gustavo');
    expect(ana.vista.mano.misCartas).toEqual(sala.partida!.mano.cartas[1]);
    expect(ana.vista.mano.mano).toBe((sala.partida!.mano.mano + 3) % 4);
    const mandado = JSON.stringify(ana);
    expect(mandado).not.toContain('semilla');
    expect(mandado).not.toContain('f0');
  });

  it('nadie puede jugar por otro', () => {
    const sala = mesa();
    pedir(sala, 'f0', { tipo: 'empezar' }, 0, 3);
    const jugada = jugadasLegales(sala.partida!)[0]!;
    const otra = sala.partida!.turno === 0 ? 'f1' : 'f0';
    const pedido: Pedido = { tipo: 'jugada', jugada };
    expect(() => pedir(sala, otra, pedido, 0, 0)).toThrow(Rechazo);
  });

  it('termina un partido entero con dos personas y dos del sistema', () => {
    const sala = mesa();
    pedir(sala, 'f0', { tipo: 'empezar' }, 0, 11);
    jugarTodo(sala);
    // O terminó el partido, o quedaron afuera las dos personas.
    expect(sala.partida!.fase === 'fin-partido' || plazoDe(sala) === null).toBe(true);
  });
});

describe('relojes', () => {
  const conTurnoDeAna = (): Sala => {
    for (let semilla = 0; ; semilla++) {
      const sala = mesa();
      pedir(sala, 'f0', { tipo: 'empezar' }, 0, semilla);
      if (sala.partida!.turno === 1) return sala;
    }
  };

  it('espera el turno entero, o menos si la persona se desconectó', () => {
    const sala = conTurnoDeAna();
    expect(plazoDe(sala)).toBeGreaterThanOrEqual(TIEMPOS.turno);
    desconectar(sala, 'f1', 5000);
    expect(plazoDe(sala)).toBe(5000 + TIEMPOS.reconexion);
    entrar(sala, 'f1', 'Ana', 6000);
    expect(plazoDe(sala)).toBeGreaterThanOrEqual(TIEMPOS.turno);
  });

  it('sin nadie conectado la mesa se queda quieta', () => {
    const sala = conTurnoDeAna();
    desconectar(sala, 'f0', 0);
    desconectar(sala, 'f1', 0);
    expect(plazoDe(sala)).toBeNull();
    entrar(sala, 'f0', 'Gustavo', 500_000);
    expect(plazoDe(sala)).toBeGreaterThan(500_000);
  });
});

describe('salas abiertas', () => {
  const abierta = (nombres: string[]): Sala => {
    const sala = crearSala(cuatro, 0, true);
    nombres.forEach((n, i) => entrar(sala, `f${i}`, n, 0));
    return sala;
  };

  it('muestra todos los lugares y tapa los insultos', () => {
    const aviso = avisoPara(abierta(['P3lotud0']), 'f0', 0);
    if (aviso?.tipo !== 'sala') throw new Error('No es la sala');
    expect(aviso.lugares.map((l) => l.sistema)).toEqual([false, true, true, true]);
    expect(aviso.lugares[0]!.nombre).toBe('Jugador');
  });

  it('una persona sola empieza en el acto', () => {
    const sala = abierta(['Ana']);
    pedir(sala, 'f0', { tipo: 'empezar' }, 0, 1);
    expect(sala.partida).not.toBeNull();
  });

  it('con más gente, cualquiera empieza y hay 5 segundos de cuenta', () => {
    const sala = abierta(['Ana', 'Luis']);
    pedir(sala, 'f1', { tipo: 'empezar' }, 1000, 1);
    pedir(sala, 'f0', { tipo: 'empezar' }, 3000, 2);
    expect(plazoDe(sala)).toBe(1000 + TIEMPOS.arranque);
    expect(vencer(sala, 5999)).toBe(false);
    expect(vencer(sala, 6000)).toBe(true);
    expect(sala.partida).not.toBeNull();
  });

  it('quien no vuelve antes de empezar deja el lugar', () => {
    const sala = abierta(['Ana', 'Luis']);
    desconectar(sala, 'f1', 0);
    expect(plazoDe(sala)).toBe(TIEMPOS.reconexion);
    vencer(sala, TIEMPOS.reconexion);
    expect(sala.personas.map((p) => p.nombre)).toEqual(['Ana']);
  });
});

describe('revancha', () => {
  /** Deja la partida terminada sin jugarla entera. */
  const terminada = (sala: Sala): Sala => {
    pedir(sala, 'f0', { tipo: 'empezar' }, 0, 3);
    sala.partida = { ...sala.partida!, fase: 'fin-partido', turno: null, ganadores: [0] };
    return sala;
  };
  const revancha = (sala: Sala, ficha: string, ahora = 1000) => pedir(sala, ficha, { tipo: 'revancha' }, ahora, 9);

  it('no se puede pedir con el partido sin terminar', () => {
    const sala = mesa();
    pedir(sala, 'f0', { tipo: 'empezar' }, 0, 3);
    expect(() => revancha(sala, 'f0')).toThrow(Rechazo);
    expect(partida(sala, 'f0').revancha).toBeUndefined();
  });

  it('arranca cuando la piden todos, con la misma gente en los mismos lugares', () => {
    const sala = terminada(mesa());
    revancha(sala, 'f1');
    expect(sala.partida!.fase).toBe('fin-partido');
    expect(partida(sala, 'f0').revancha).toEqual([false, true, false, false]);
    expect(partida(sala, 'f1').revancha).toEqual([true, false, false, false]);
    revancha(sala, 'f0');
    expect(sala.partida!.fase).toBe('jugando');
    expect(partida(sala, 'f0').numero).toBe(2);
    expect(sala.personas.map((p) => p.nombre)).toEqual(['Gustavo', 'Ana']);
  });

  it('arranca igual a los 30 segundos, sin dejar afuera a quien no contestó', () => {
    const sala = terminada(mesa());
    revancha(sala, 'f1');
    expect(plazoDe(sala)).toBe(1000 + TIEMPOS.revancha);
    expect(vencer(sala, plazoDe(sala)!, 3)).toBe(true);
    expect(sala.partida!.fase).toBe('jugando');
    expect(sala.personas).toHaveLength(2);
  });

  it('quien sale de la mesa deja el lugar al sistema, aunque sea quien la armó', () => {
    const sala = terminada(mesa());
    revancha(sala, 'f1');
    pedir(sala, 'f0', { tipo: 'salir' }, 2000, 0);
    expect(sala.partida!.fase).toBe('jugando');
    expect(partida(sala, 'f1').lugares.filter((l) => l.sistema)).toHaveLength(3);
  });

  it('a quien se le cortó la señal se le guarda el lugar', () => {
    const sala = terminada(mesa());
    desconectar(sala, 'f0', 500);
    revancha(sala, 'f1');
    expect(sala.partida!.fase).toBe('jugando');
    entrar(sala, 'f0', 'Gustavo', 3000);
    expect(partida(sala, 'f0').numero).toBe(2);
  });

  it('se puede pedir si quedaron afuera todas las personas y sobra gente del sistema', () => {
    const sala = mesa(['Gustavo']);
    pedir(sala, 'f0', { tipo: 'empezar' }, 0, 3);
    const jugadores = sala.partida!.jugadores.map((j, i) => (i === 0 ? { ...j, eliminado: true } : j));
    sala.partida = { ...sala.partida!, fase: 'fin-mano', turno: null, jugadores };
    expect(plazoDe(sala)).toBeNull();
    revancha(sala, 'f0');
    expect(sala.partida!.fase).toBe('jugando');
    expect(sala.partida!.jugadores.every((j) => !j.eliminado)).toBe(true);
  });
});
