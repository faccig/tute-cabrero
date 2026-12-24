/** La mesa: rivales alrededor, la baza en el centro y tus cartas abajo. */
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { fuerza, paloDe, PALOS, type Carta, type Jugada as Accion, type Vista } from '../motor';
import { CartaSvg, Dorso, IconoPalo } from './Cartas';
import { PAUSA_DE_BAZA } from '../red/ritmo';
import { FinDeMano, FinDePartido, type Revancha, type Salida } from './Fin';
import type { Ajustes } from './guardado';
import { Ayuda } from './Reglas';
import { nombreDeCanto, nombreDeCarta, porQueNo, useNombre, YO } from './textos';
import { factorDe } from './usePartida';

type Punto = [x: number, y: number];

/** Lugar de cada rival (en % de la mesa), empezando por el de tu derecha. */
const LUGARES: Record<number, Punto[]> = {
  2: [[81, 24], [19, 24]],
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

/** A los costados, el pilón y el cartel de canto se acomodan para no salirse de la pantalla. */
const claseDeLugar = (x: number): string =>
  Math.abs(x - 50) <= 25 ? 'lugar' : `lugar costado ${x < 50 ? 'izquierda' : 'derecha'}`;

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

/** El pilón de cartas levantadas: se ve quién hizo bazas, no cuántos puntos. */
function Pilon({ bazas }: { bazas: number }) {
  if (bazas === 0) return null;
  return (
    <span className="pilon" role="img" aria-label={`${bazas} ${bazas === 1 ? 'baza levantada' : 'bazas levantadas'}`}>
      {Array.from({ length: Math.min(bazas, 8) }, (_, i) => (
        <span key={i} className="dorso" style={{ translate: `${i * 2}px ${i * -3}px`, rotate: `${i % 2 ? 7 : -5}deg` }} />
      ))}
    </span>
  );
}

interface PropsJugador {
  vista: Vista;
  asiento: number;
  limite: number;
  bazas: number;
  gana: boolean;
  sinSenal?: boolean;
}

function Jugador({ vista, asiento, limite, bazas, gana, sinSenal }: PropsJugador) {
  const nombreDe = useNombre();
  const { mano } = vista;
  const { derrotas, eliminado } = vista.jugadores[asiento]!;
  const canto = vista.eventos.find((e) => e.tipo === 'canto' && e.canto.jugador === asiento);
  const clases = ['jugador', asiento === YO ? 'yo' : '', vista.turno === asiento ? 'turno' : '', eliminado ? 'afuera' : '', gana ? 'gana-baza' : ''];
  return (
    <section className={clases.join(' ')} aria-label={`Jugador ${nombreDe(asiento)}`}>
      <Pilon bazas={bazas} />
      <div className="ficha">
        <strong>{nombreDe(asiento)}</strong>
        <Porotos derrotas={derrotas} limite={limite} />
        {!eliminado && mano.mano === asiento && <span className="marca">mano</span>}
        {eliminado && <span className="marca">afuera</span>}
        {!eliminado && sinSenal && <span className="marca">sin señal</span>}
      </div>
      {asiento !== YO && !eliminado && (
        <div className="abanico" role="img" aria-label={`${mano.cantidadCartas[asiento]} cartas`}>
          {Array.from({ length: mano.cantidadCartas[asiento]! }, (_, i) => (
            <Dorso key={i} />
          ))}
        </div>
      )}
      {asiento !== YO && canto?.tipo === 'canto' && (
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
  const nombreDe = useNombre();
  if (mano.bazas.length > 0 || mano.mesa.length === mano.activos.length) return null;
  const lineas = mano.cambios.map(
    (c) =>
      `${c.jugador === YO ? 'Cambiaste' : `${nombreDe(c.jugador)} cambió`} el ${nombreDeCarta(c.entrega)} por ${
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

/** Los cambios del arranque, con las cartas a la vista, hasta que tocás "Seguir". */
function Cambios({ vista, alSeguir }: { vista: Vista; alSeguir: () => void }) {
  const nombreDe = useNombre();
  return (
    <div className="velo">
      <div className="papel" role="dialog" aria-label="Cambio de cartas">
        <h2>Cambio de cartas</h2>
        {vista.mano.cambios.map((c) => (
          <div key={c.entrega} className="cambio">
            <p>
              <strong>{c.jugador === YO ? 'Vos cambiaste' : `${nombreDe(c.jugador)} cambió`}</strong>
            </p>
            <div className="trueque">
              <figure>
                <div role="img" aria-label={nombreDeCarta(c.entrega)}>
                  <CartaSvg carta={c.entrega} />
                </div>
                <figcaption>deja</figcaption>
              </figure>
              <span className="flecha" aria-hidden="true">
                ⇄
              </span>
              <figure>
                {c.recibe ? (
                  <div role="img" aria-label={nombreDeCarta(c.recibe)}>
                    <CartaSvg carta={c.recibe} />
                  </div>
                ) : (
                  <div role="img" aria-label="Carta boca abajo">
                    <span className="dorso grande" />
                  </div>
                )}
                <figcaption>se lleva</figcaption>
              </figure>
            </div>
          </div>
        ))}
        <button type="button" onClick={alSeguir}>
          Seguir
        </button>
      </div>
    </div>
  );
}

/** Los cambios de cartas del arranque se muestran una vez por mano. */
export function useCambios(vista: Vista | null, partido = 0): [boolean, () => void] {
  /** Número de la mano cuyos cambios ya viste. */
  const [visto, setVisto] = useState(0);
  const mano = vista?.mano;
  // En línea se juegan varios partidos seguidos y cada uno vuelve a contar desde la mano 1.
  const esta = partido * 1000 + (mano?.numero ?? 0);
  const mostrar = !!mano && mano.cambios.length > 0 && mano.bazas.length === 0 && mano.mesa.length === 0 && visto !== esta;
  return [mostrar, () => setVisto(esta)];
}

interface Props {
  vista: Vista;
  ajustes: Ajustes;
  enPausa: boolean;
  cambios: [boolean, () => void];
  /** Lo que la persona hace: jugar o cantar. */
  alJugar: (accion: Accion) => void;
  alRepartir: () => void;
  alSalir: () => void;
  /** Los botones del final. */
  salidas: Salida[];
  /** Solo en línea. */
  esperando?: boolean;
  sinSenal?: boolean[];
  /** Hora a la que el sistema juega por vos. */
  limite?: number | null;
  revancha?: Revancha;
  /** Avisa cuando se abre o se cierra la ayuda, para frenar a los rivales. */
  alAyudar?: (abierta: boolean) => void;
  /** Solo en la práctica guiada. */
  guia?: ReactNode;
  practica?: { pedida?: Carta; quieto: boolean };
}

/** Segundos que quedan, solo cuando ya son pocos. */
function useApuro(limite: number | null | undefined): number | null {
  const [ahora, setAhora] = useState(Date.now);
  useEffect(() => {
    if (!limite) return;
    setAhora(Date.now());
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [limite]);
  if (!limite) return null;
  const segundos = Math.ceil((limite - ahora) / 1000);
  return segundos > 0 && segundos <= 15 ? segundos : null;
}

export function Mesa(props: Props) {
  const { vista, ajustes, enPausa, alJugar, alRepartir, alSalir, salidas } = props;
  const [mostrarCambios, cerrarCambios] = props.cambios;
  const nombreDe = useNombre();
  const { mano } = vista;
  const apuro = useApuro(props.limite);
  const [mirando, setMirando] = useState(false);
  const total = vista.reglas.jugadores;
  const angosta = usePantallaAngosta();
  const [elegida, setElegida] = useState<Carta | null>(null);
  const [verBaza, setVerBaza] = useState(false);

  const [ayuda, setAyuda] = useState(false);
  const ayudar = (abierta: boolean) => {
    setAyuda(abierta);
    props.alAyudar?.(abierta);
  };
  /** Por qué no va la carta que tocaste. Se borra cuando cambia la mesa. */
  const [motivo, setMotivo] = useState('');
  useEffect(() => setMotivo(''), [mano.mesa.length, mano.bazas.length, mano.numero]);

  const meToca = !props.practica?.quieto && !mostrarCambios && !enPausa && vista.fase === 'jugando' && vista.turno === YO;
  const ultima = mano.bazas[mano.bazas.length - 1];
  // La baza recién ganada queda un momento en la mesa antes de levantarse.
  const recienGanada = enPausa && vista.eventos.some((e) => e.tipo === 'baza');
  const enMesa = recienGanada ? ultima!.jugadas : mano.mesa;

  // Primero se ve la baza completa y quién gana; después las cartas viajan hasta esa persona.
  const [recogida, setRecogida] = useState<number | null>(null);
  const numeroDeBaza = mano.numero * 100 + mano.bazas.length;
  const recogiendo = recienGanada && recogida === numeroDeBaza;
  const factor = factorDe(ajustes);
  useEffect(() => {
    if (!recienGanada) return;
    const t = setTimeout(() => setRecogida(numeroDeBaza), PAUSA_DE_BAZA * 0.65 * factor);
    return () => clearTimeout(t);
  }, [recienGanada, numeroDeBaza, factor]);

  // La baza que todavía está en la mesa no cuenta en el pilón.
  const levantadas = recienGanada ? mano.bazas.slice(0, -1) : mano.bazas;
  const propsDe = (asiento: number) => ({
    vista,
    asiento,
    limite: vista.reglas.derrotas,
    sinSenal: props.sinSenal?.[asiento],
    bazas: levantadas.filter((b) => b.ganador === asiento).length,
    gana: recienGanada && ultima!.ganador === asiento,
  });

  const cartas = ordenar(mano.misCartas, mano.triunfo);
  const porFila = angosta && cartas.length > 7 ? Math.ceil(cartas.length / 2) : cartas.length;
  const filas = [cartas.slice(0, porFila), cartas.slice(porFila)].filter((f) => f.length > 0);

  const tocar = (carta: Carta) => {
    if (!vista.cartasJugables.includes(carta)) {
      setElegida(null);
      return setMotivo(porQueNo(carta, vista.cartasJugables, mano.mesa[0]!.carta, mano.triunfo));
    }
    const pedida = props.practica?.pedida;
    if (pedida && carta !== pedida) return setMotivo(`En este paso tirá el ${nombreDeCarta(pedida)}.`);
    setMotivo('');
    if (elegida !== carta) return setElegida(carta);
    setElegida(null);
    alJugar({ tipo: 'jugar', jugador: YO, carta });
  };

  let mensaje = '';
  if (recienGanada) mensaje = '';
  else if (meToca) mensaje = `${motivo || (elegida ? 'Tocá de nuevo para jugarla' : 'Te toca')}${apuro ? ` · ${apuro} s` : ''}`;
  else if (!props.practica?.quieto && vista.fase === 'jugando' && vista.turno !== null && vista.turno !== YO) mensaje = `Juega ${nombreDe(vista.turno)}`;

  const miCanto = vista.eventos.find((e) => e.tipo === 'canto' && e.canto.jugador === YO);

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
        <button type="button" className="chico" aria-label="Ayuda" onClick={() => ayudar(true)}>
          ?
        </button>
      </header>
      {props.guia}

      <div className="pano">
        {Array.from({ length: total - 1 }, (_, i) => i + 1).map((a) => (
          <div key={a} className={claseDeLugar(lugarDe(a, total)[0])} style={enPosicion(lugarDe(a, total))}>
            <Jugador {...propsDe(a)} />
          </div>
        ))}
        <div role="group" aria-label="Cartas en la mesa">
          {enMesa.map((j) => (
            <div
              key={j.carta}
              className={['jugada', recienGanada && ultima!.ganador === j.jugador ? 'gana' : '', recogiendo ? 'recogida' : ''].join(' ')}
              style={recogiendo ? enPosicion(lugarDe(ultima!.ganador, total)) : enLaBaza(j.jugador, total)}
              role="img"
              aria-label={`${nombreDeCarta(j.carta)}, de ${nombreDe(j.jugador)}`}
            >
              <CartaSvg carta={j.carta} />
            </div>
          ))}
        </div>
        {recienGanada && (
          <p className="cartel" role="status">
            {ultima!.ganador === YO ? '¡Te llevás la baza!' : `Se la lleva ${nombreDe(ultima!.ganador)}`}
          </p>
        )}
        <Aviso vista={vista} />
      </div>

      <div className="mi-barra">
        <Jugador {...propsDe(YO)} />
        {/* Tu canto va en el lugar del mensaje, para no tapar la mesa ni tu ficha. */}
        <p className="mensaje" aria-live="polite">
          {miCanto?.tipo === 'canto' && enPausa ? <span className="globo propio">¡{nombreDeCanto(miCanto.canto)}!</span> : mensaje}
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
                  alJugar({ tipo: 'cantar', jugador: YO, ...opcion });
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
                className={['carta', elegida === c ? 'elegida' : '', meToca && props.practica?.pedida === c ? 'marcada' : '', meToca && !vista.cartasJugables.includes(c) ? 'apagada' : ''].join(' ')}
                aria-label={nombreDeCarta(c)}
                aria-pressed={elegida === c}
                // La que no va sigue respondiendo al toque, para decir por qué.
                disabled={!meToca}
                aria-disabled={!meToca || !vista.cartasJugables.includes(c)}
                onClick={() => tocar(c)}
              >
                <CartaSvg carta={c} />
              </button>
            ))}
          </div>
        ))}
      </div>

      {ayuda && <Ayuda cerrar={() => ayudar(false)} />}

      {mostrarCambios && <Cambios vista={vista} alSeguir={cerrarCambios} />}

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

      {/* La práctica cuenta el final a su manera. */}
      {terminado && !props.practica && vista.fase === 'fin-mano' && !afuera && (
        <FinDeMano vista={vista} alSeguir={alRepartir} esperando={props.esperando} />
      )}
      {terminado && (vista.fase === 'fin-partido' || (afuera && !mirando)) && (
        <FinDePartido
          vista={vista}
          revancha={props.revancha}
          salidas={
            // Si ya se puede pedir revancha, la mesa no sigue: no hay nada que mirar.
            vista.fase !== 'fin-partido' && props.sinSenal && !props.revancha
              ? [{ texto: 'Seguir mirando', accion: () => setMirando(true) }, ...salidas]
              : salidas
          }
        />
      )}
    </main>
  );
}
