/** Gira una vista para que quien mira quede en el asiento 0, como en la mesa de uno solo. */
import type { Asiento, Canto, Evento, Vista } from '../motor';

export function rotarVista(vista: Vista): Vista {
  const n = vista.reglas.jugadores;
  const g = (a: Asiento): Asiento => (a - vista.yo + n) % n;
  const porAsiento = <T>(lista: T[]): T[] => lista.map((_, i) => lista[(i + vista.yo) % n]!);
  const conJugador = <T extends { jugador: Asiento }>(x: T): T => ({ ...x, jugador: g(x.jugador) });
  const canto = (c: Canto): Canto => conJugador(c);
  const baza = (b: Vista['mano']['bazas'][number]) => ({ jugadas: b.jugadas.map(conJugador), ganador: g(b.ganador) });
  const resultado = (r: NonNullable<Vista['resultado']>) => ({
    ...r,
    puntos: porAsiento(r.puntos),
    perdedores: r.perdedores.map(g),
    eliminados: r.eliminados.map(g),
  });
  const evento = (e: Evento): Evento => {
    switch (e.tipo) {
      case 'reparto':
        return { ...e, mano: g(e.mano) };
      case 'cambio':
        return { ...e, cambio: conJugador(e.cambio) };
      case 'carta':
        return conJugador(e);
      case 'canto':
        return { ...e, canto: canto(e.canto) };
      case 'baza':
        return { ...e, baza: baza(e.baza) };
      case 'fin-mano':
        return { ...e, resultado: resultado(e.resultado) };
      case 'fin-partido':
        return { ...e, ganadores: e.ganadores.map(g) };
    }
  };
  const { mano } = vista;
  return {
    ...vista,
    yo: 0,
    jugadores: porAsiento(vista.jugadores),
    turno: vista.turno === null ? null : g(vista.turno),
    resultado: vista.resultado && resultado(vista.resultado),
    ganadores: vista.ganadores && vista.ganadores.map(g),
    eventos: vista.eventos.map(evento),
    mano: {
      ...mano,
      activos: mano.activos.map(g).sort((a, b) => a - b),
      repartidor: g(mano.repartidor),
      mano: g(mano.mano),
      muestra: mano.muestra && conJugador(mano.muestra),
      cambios: mano.cambios.map(conJugador),
      mesa: mano.mesa.map(conJugador),
      bazas: mano.bazas.map(baza),
      cantos: mano.cantos.map(canto),
      cantidadCartas: porAsiento(mano.cantidadCartas),
    },
  };
}
