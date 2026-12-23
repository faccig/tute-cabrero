/** La mesa: rivales alrededor, la baza en el centro y tus cartas abajo. */
import { useEffect, useState, type CSSProperties } from 'react';
import { aplicar, fuerza, paloDe, PALOS, vistaDe, type Carta, type Estado, type Vista } from '../motor';
import { CartaSvg, Dorso, IconoPalo } from './Cartas';
import { FinDeMano, FinDePartido } from './Fin';
import type { Ajustes } from './guardado';
import { nombreDe, nombreDeCanto, nombreDeCarta, YO } from './textos';
import { usePartida } from './usePartida';

type Punto = [x: number, y: number];

/** Lugar de cada rival (en % de la mesa), empezando por el de tu derecha. */
const LUGARES: Record<number, Punto[]> = {
  2: [[81, 19], [19, 19]],
  3: [[84, 36], [50, 13], [16, 36]],
  4: [[85, 47], [71, 14], [29, 14], [15, 47]],
};
const CENTRO: Punto = [50, 57];

const lugarDe = (asiento: number, total: number): Punto =>
  asiento === YO ? [50, 100] : LUGARES[total - 1]![asiento - 1]!;

/** Dónde cae la carta de cada uno: a mitad de camino entre el centro y su lugar. */
function enLaBaza(asiento: number, total: number): CSSProperties {
  const [x, y] = lugarDe(asiento, total);
  if (asiento === YO) return { left: '50%', top: '80%' };
  return { left: `${CENTRO[0] + (x - CENTRO[0]) * 0.62}%`, top: `${CENTRO[1] + (y - CENTRO[1]) * 0.5}%` };
}

const enPosicion = ([x, y]: Punto): CSSProperties => ({ left: `${x}%`, top: `${y}%` });

function Porotos({ derrotas, limite }: { derrotas: number; limite: number }) {
  return (
    <span className="porotos" role="img" aria-label={`${derrotas} de ${limite} derrotas`}>
      {Array.from({ length: limite }, (_, i) => (
        <span key={i} className={i < derrotas ? 'poroto lleno' : 'poroto'} />
      ))}
    </span>
  );
}

function Jugador({ vista, asiento, limite }: { vista: Vista; asiento: number; limite: number }) {
  const { mano } = vista;
  const { derrotas, eliminado } = vista.jugadores[asiento]!;
  const canto = vista.eventos.find((e) => e.tipo === 'canto' && e.canto.jugador === asiento);
  const clases = ['jugador', asiento === YO ? 'yo' : '', vista.turno === asiento ? 'turno' : '', eliminado ? 'afuera' : ''];
  return (
    <section className={clases.join(' ')} aria-label={`Jugador ${nombreDe(asiento)}`}>
      <div className="ficha">
        <strong>{nombreDe(asiento)}</strong>
        <Porotos derrotas={derrotas} limite={limite} />
        {!eliminado && mano.mano === asiento && <span className="marca">mano</span>}
        {eliminado && <span className="marca">afuera</span>}
      </div>
      {asiento !== YO && !eliminado && (
        <div className="abanico" role="img" aria-label={`${mano.cantidadCartas[asiento]} cartas`}>
          {Array.from({ length: mano.cantidadCartas[asiento]! }, (_, i) => (
            <Dorso key={i} />
          ))}
        </div>
      )}
      {canto?.tipo === 'canto' && (
        <p className="globo" role="status">
          ¡{nombreDeCanto(canto.canto)}!
        </p>
      )}
    </section>
  );
}

/** Ordena por palo (el triunfo primero) y de mayor a menor. */
const ordenar = (cartas: Carta[], triunfo: string): Carta[] => {
  const palo = (c: Carta) => (paloDe(c) === triunfo ? -1 : PALOS.indexOf(paloDe(c)));
  return [...cartas].sort((a, b) => palo(a) - palo(b) || fuerza(b) - fuerza(a));
};

function usePantallaAngosta() {
  const consulta = '(max-width: 599px)';
  const [angosta, setAngosta] = useState(() => matchMedia(consulta).matches);
  useEffect(() => {
    const m = matchMedia(consulta);
    const cambiar = () => setAngosta(m.matches);
    m.addEventListener('change', cambiar);
    return () => m.removeEventListener('change', cambiar);
  }, []);
  return angosta;
}

function Aviso({ vista }: { vista: Vista }) {
  const { mano } = vista;
  if (mano.bazas.length > 0 || mano.mesa.length === mano.activos.length) return null;
  const lineas = mano.cambios.map(
    (c) =>
      `${nombreDe(c.jugador)} ${c.jugador === YO ? 'cambiaste' : 'cambió'} el ${nombreDeCarta(c.entrega)} por ${
        c.recibe ? `el ${nombreDeCarta(c.recibe)}` : 'la que sobraba'
      }.`,
  );
  if (mano.muestra) {
    const quien = mano.muestra.jugador;
    lineas.push(`Muestra: ${nombreDeCarta(mano.muestra.carta)}, ${quien === YO ? 'la tenés vos' : `la tiene ${nombreDe(quien)}`}.`);
  }
  if (mano.esDesempate) lineas.unshift('Vuelta de desempate.');
  if (lineas.length === 0) return null;
  return (
    <div className="aviso">
      {lineas.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  );
}

interface Props {
  estado: Estado;
  ajustes: Ajustes;
  alCambiar: (e: Estado) => void;
  alSalir: () => void;
  alTerminar: () => void;
}

export function Mesa({ estado, ajustes, alCambiar, alSalir, alTerminar }: Props) {
  const { enPausa } = usePartida(estado, alCambiar, ajustes);
  const vista = vistaDe(estado, YO);
  const { mano } = vista;
  const total = vista.reglas.jugadores;
  const angosta = usePantallaAngosta();
  const [elegida, setElegida] = useState<Carta | null>(null);
  const [verBaza, setVerBaza] = useState(false);

  const meToca = !enPausa && vista.fase === 'jugando' && vista.turno === YO;
  const ultima = mano.bazas[mano.bazas.length - 1];
  // La baza recién ganada queda un momento en la mesa antes de levantarse.
  const recienGanada = enPausa && vista.eventos.some((e) => e.tipo === 'baza');
  const enMesa = recienGanada ? ultima!.jugadas : mano.mesa;

  const cartas = ordenar(mano.misCartas, mano.triunfo);
  const porFila = angosta && cartas.length > 7 ? Math.ceil(cartas.length / 2) : cartas.length;
  const filas = [cartas.slice(0, porFila), cartas.slice(porFila)].filter((f) => f.length > 0);

  const tocar = (carta: Carta) => {
    if (elegida !== carta) return setElegida(carta);
    setElegida(null);
    alCambiar(aplicar(estado, { tipo: 'jugar', jugador: YO, carta }));
  };

  let mensaje = '';
  if (recienGanada) mensaje = ultima!.ganador === YO ? 'Te llevás la baza' : `La baza es de ${nombreDe(ultima!.ganador)}`;
  else if (meToca) mensaje = elegida ? 'Tocá de nuevo para jugarla' : 'Te toca';
  else if (vista.fase === 'jugando' && vista.turno !== null && vista.turno !== YO) mensaje = `Juega ${nombreDe(vista.turno)}`;

  const terminado = !enPausa && vista.fase !== 'jugando';
  const afuera = vista.jugadores[YO]!.eliminado;

  return (
    <main className="mesa">
      <header>
        <button type="button" className="chico" onClick={alSalir}>
          Menú
        </button>
        <div className="triunfo" role="status" aria-label={`Triunfo: ${mano.triunfo}`}>
          Triunfo <IconoPalo palo={mano.triunfo} tam={24} /> <strong>{mano.triunfo}</strong>
          {mano.sobrante && <span className="sobra">sobra el {nombreDeCarta(mano.sobrante)}</span>}
        </div>
        <button type="button" className="chico" disabled={!ultima} onClick={() => setVerBaza(true)}>
          Última baza
        </button>
      </header>

      <div className="pano">
        {Array.from({ length: total - 1 }, (_, i) => i + 1).map((a) => (
          <div key={a} className="lugar" style={enPosicion(lugarDe(a, total))}>
            <Jugador vista={vista} asiento={a} limite={vista.reglas.derrotas} />
          </div>
        ))}
        <div role="group" aria-label="Cartas en la mesa">
          {enMesa.map((j) => (
            <div
              key={j.carta}
              className={recienGanada && ultima!.ganador === j.jugador ? 'jugada gana' : 'jugada'}
              style={enLaBaza(j.jugador, total)}
              role="img"
              aria-label={`${nombreDeCarta(j.carta)}, de ${nombreDe(j.jugador)}`}
            >
              <CartaSvg carta={j.carta} />
            </div>
          ))}
        </div>
        <Aviso vista={vista} />
      </div>

      <div className="mi-barra">
        <Jugador vista={vista} asiento={YO} limite={vista.reglas.derrotas} />
        <p className="mensaje" aria-live="polite">
          {mensaje}
        </p>
        <div className="cantos">
          {!enPausa &&
            vista.cantosPosibles.map((opcion) => (
              <button
                key={nombreDeCanto(opcion)}
                type="button"
                className="canto"
                onClick={() => {
                  setElegida(null);
                  alCambiar(aplicar(estado, { tipo: 'cantar', jugador: YO, ...opcion }));
                }}
              >
                Cantar {nombreDeCanto(opcion).toLowerCase()}
              </button>
            ))}
        </div>
      </div>

      <div className="mi-mano" role="group" aria-label="Tus cartas">
        {filas.map((fila, i) => (
          <div key={i} className="fila">
            {fila.map((c) => (
              <button
                key={c}
                type="button"
                className={['carta', elegida === c ? 'elegida' : '', meToca && !vista.cartasJugables.includes(c) ? 'apagada' : ''].join(' ')}
                aria-label={nombreDeCarta(c)}
                aria-pressed={elegida === c}
                disabled={!meToca || !vista.cartasJugables.includes(c)}
                onClick={() => tocar(c)}
              >
                <CartaSvg carta={c} />
              </button>
            ))}
          </div>
        ))}
      </div>

      {verBaza && ultima && (
        <div className="velo" onClick={() => setVerBaza(false)}>
          <div className="papel" role="dialog" aria-label="Última baza">
            <h2>Última baza</h2>
            <div className="baza-vista">
              {ultima.jugadas.map((j) => (
                <figure key={j.carta}>
                  <div role="img" aria-label={nombreDeCarta(j.carta)}>
                    <CartaSvg carta={j.carta} />
                  </div>
                  <figcaption className={j.jugador === ultima.ganador ? 'gano' : ''}>{nombreDe(j.jugador)}</figcaption>
                </figure>
              ))}
            </div>
            <button type="button">Cerrar</button>
          </div>
        </div>
      )}

      {terminado && vista.fase === 'fin-mano' && !afuera && (
        <FinDeMano vista={vista} alSeguir={() => alCambiar(aplicar(estado, { tipo: 'repartir' }))} />
      )}
      {terminado && (vista.fase === 'fin-partido' || afuera) && <FinDePartido vista={vista} alTerminar={alTerminar} />}
    </main>
  );
}
