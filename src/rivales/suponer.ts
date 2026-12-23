/**
 * Reparte al azar las cartas que no se ven, respetando lo que la mesa dejó saber:
 * el que no siguió el palo no lo tiene, el que no mató no puede matar.
 */
import {
  cartasNoVistas,
  cartasSabidas,
  estadoSupuesto,
  fuerza,
  jugadaGanadora,
  paloDe,
  type Carta,
  type Estado,
  type Vista,
} from '../motor';

export type Azar = () => number;

/** `true` si `carta` puede estar en la mano de ese asiento. */
type Puede = (carta: Carta) => boolean;

export function restricciones(vista: Vista): Puede[] {
  const { triunfo, bazas, mesa, cantidadCartas } = vista.mano;
  const prohibidas: Puede[][] = cantidadCartas.map(() => []);

  for (const jugadas of [...bazas.map((b) => b.jugadas), mesa]) {
    for (let i = 1; i < jugadas.length; i++) {
      const { jugador, carta } = jugadas[i]!;
      const salida = paloDe(jugadas[0]!.carta);
      const ganando = jugadaGanadora(jugadas.slice(0, i), triunfo).carta;
      const mata = (c: Carta) =>
        paloDe(c) === paloDe(ganando) ? fuerza(c) > fuerza(ganando) : paloDe(c) === triunfo;

      if (paloDe(carta) === salida) {
        // Siguió el palo sin matar: no tiene ninguna de ese palo que mate.
        if (!mata(carta)) prohibidas[jugador]!.push((c) => paloDe(c) === salida && mata(c));
      } else {
        prohibidas[jugador]!.push((c) => paloDe(c) === salida);
        // Sin el palo y sin matar: tampoco tiene un triunfo que mate.
        if (!mata(carta)) prohibidas[jugador]!.push((c) => paloDe(c) === triunfo && mata(c));
      }
    }
  }
  return prohibidas.map((reglas) => (c: Carta) => !reglas.some((prohibe) => prohibe(c)));
}

function mezclar<T>(lista: T[], azar: Azar): T[] {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [lista[i], lista[j]] = [lista[j]!, lista[i]!];
  }
  return lista;
}

/** Devuelve una función que arma, cada vez, un mundo posible distinto. */
export function sorteador(vista: Vista, azar: Azar): () => Estado {
  const sabidas = cartasSabidas(vista);
  const libres = cartasNoVistas(vista);
  const puede = restricciones(vista);
  const faltan = vista.mano.cantidadCartas.map((n, a) => n - sabidas[a]!.length);
  const sobraOculta = vista.mano.haySobrante && vista.mano.sobrante === null;

  const intentar = (respetar: boolean) => {
    const cartas = sabidas.map((s) => [...s]);
    const lugar = [...faltan];
    let lugarSobra = sobraOculta ? 1 : 0;
    let sobrante: Carta | null = null;
    const admiten = (c: Carta) => lugar.map((n, a) => (n > 0 && (!respetar || puede[a]!(c)) ? n : 0));
    // Primero las cartas con menos lugares posibles, para no quedar trabado.
    const orden = mezclar([...libres], azar)
      .map((c) => ({ c, opciones: admiten(c).filter((n) => n > 0).length + lugarSobra }))
      .sort((x, y) => x.opciones - y.opciones);

    for (const { c } of orden) {
      const pesos = [...admiten(c), lugarSobra];
      const total = pesos.reduce((s, n) => s + n, 0);
      if (total === 0) {
        if (respetar) return null;
        continue;
      }
      let tiro = azar() * total;
      const elegido = pesos.findIndex((n) => (tiro -= n) < 0);
      if (elegido === lugar.length) {
        sobrante = c;
        lugarSobra = 0;
      } else {
        cartas[elegido]!.push(c);
        lugar[elegido]!--;
      }
    }
    return estadoSupuesto(vista, cartas, sobrante);
  };

  return () => {
    for (let i = 0; i < 20; i++) {
      const mundo = intentar(true);
      if (mundo) return mundo;
    }
    return intentar(false)!;
  };
}
