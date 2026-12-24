/**
 * El tutorial: dos pantallas que cuentan el objetivo, una jugada para zafar del
 * medio y una mano entera comentada por Don Cacho, en la mesa de verdad.
 * No toca el partido guardado.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { aplicar, cartasLegales, vistaDe, type Carta, type Estado } from '../motor';
import { CartaSvg } from './Cartas';
import type { Ajustes } from './guardado';
import {
  avanzar,
  jugadaInicial,
  JUGADAS,
  manoComentada,
  marcador,
  momento,
  PREFIEREN,
  PUNTOS_PREVIOS,
} from './guion';
import { Mesa } from './Mesa';
import { Hoja } from './Pantallas';
import { sonar } from './sonido';
import { useNombre, YO } from './textos';
import { factorDe, usePausa } from './usePartida';

/** Cuánto tarda cada carta que cae sola. */
const RITMO = 600;

function Introduccion({ seguir, salir }: { seguir: () => void; salir: () => void }) {
  const [pagina, setPagina] = useState(0);
  if (pagina === 0) {
    return (
      <Hoja titulo="¿De qué se trata?" volver={salir}>
        <p>
          El Tute Cabrero es un juego de cartas de bar, de 3 a 5 jugadores. Acá no hace falta ganar: hay que{' '}
          <strong>no quedar en el medio</strong>.
        </p>
        <ul className="podio" aria-label="Ejemplo de una mano">
          <li className="salva">
            <b>70</b>se salva
          </li>
          <li className="pierde">
            <b>45</b>pierde
          </li>
          <li className="salva">
            <b>15</b>se salva
          </li>
        </ul>
        <p>Se salvan el que más suma y el que menos suma. Los del medio pierden. Con cuatro derrotas, quedás afuera.</p>
        <button type="button" onClick={() => setPagina(1)}>
          Siguiente
        </button>
        <button type="button" className="enlace" onClick={seguir}>
          Saltar
        </button>
      </Hoja>
    );
  }
  const valores: [Carta, string][] = [
    ['oro-1', '11'],
    ['copa-3', '10'],
    ['espada-12', '4'],
    ['basto-11', '3'],
    ['oro-10', '2'],
  ];
  return (
    <Hoja titulo="¿Cómo se suma?" volver={() => setPagina(0)}>
      <p>En cada vuelta, todos tiran una carta y uno se lleva todas. Eso es una baza.</p>
      <ul className="valores" aria-label="Cuánto vale cada carta">
        {valores.map(([carta, vale]) => (
          <li key={carta}>
            <CartaSvg carta={carta} />
            <b>{vale}</b>
          </li>
        ))}
      </ul>
      <p className="nota">As, tres, rey, caballo y sota. El resto vale 0.</p>
      <p>Gana la más alta del palo que salió, salvo que alguien tire triunfo: ese palo le gana a los demás.</p>
      <button type="button" onClick={seguir}>
        Ver una jugada
      </button>
    </Hoja>
  );
}

/** Los puntos a la vista, que en un partido de verdad no se muestran. */
function Marcador({ puntos }: { puntos: (number | null)[] }) {
  const nombreDe = useNombre();
  return (
    <ul className="marcador" aria-label="Puntos">
      {puntos.map((p, a) => (
        <li key={a}>
          {nombreDe(a)} <b>{p ?? '—'}</b>
        </li>
      ))}
    </ul>
  );
}

function Guia({ quien, puntos, children }: { quien?: string; puntos: (number | null)[]; children: ReactNode }) {
  return (
    <div className="guia" role="region" aria-label="Práctica">
      <Marcador puntos={puntos} />
      <div role="status">
        {quien && <strong>{quien}: </strong>}
        {children}
      </div>
    </div>
  );
}

function useSonido(estado: Estado, ajustes: Ajustes) {
  const sonado = useRef(estado);
  useEffect(() => {
    if (sonado.current !== estado && ajustes.sonido) sonar(estado.eventos);
    sonado.current = estado;
  }, [estado, ajustes.sonido]);
}

interface PropsDeMano {
  ajustes: Ajustes;
  salir: () => void;
  jugar: () => void;
}

/** Zafá del medio: te quedan dos cartas y vos decidís el orden. */
function Zafa({ ajustes, salir, jugar, otraVez, conCacho }: PropsDeMano & { otraVez: () => void; conCacho: () => void }) {
  const [estado, setEstado] = useState(jugadaInicial);
  const [ayuda, setAyuda] = useState(false);
  const factor = factorDe(ajustes);
  const enPausa = usePausa(estado, factor);
  useSonido(estado, ajustes);
  const terminada = estado.fase !== 'jugando' && !enPausa;
  const puntos = marcador(estado, PUNTOS_PREVIOS);
  // Te salvás si no quedaste entre los otros dos.
  const zafaste = terminada && !estado.resultado?.vaADesempate && puntos[YO]! > puntos[1]!;

  useEffect(() => {
    const j = estado.turno;
    if (enPausa || ayuda || estado.fase !== 'jugando' || j === null) return;
    const legales = cartasLegales(estado, j);
    // Tus cartas solo caen solas cuando ya no queda nada que elegir.
    if (j === YO && estado.mano.cartas[YO]!.length > 1) return;
    const carta = PREFIEREN[j]?.find((c) => legales.includes(c)) ?? legales[0]!;
    const t = setTimeout(() => setEstado(aplicar(estado, { tipo: 'jugar', jugador: j, carta })), RITMO * factor);
    return () => clearTimeout(t);
  }, [estado, enPausa, ayuda, factor]);

  const empezada = estado.mano.mesa.length > 0 || estado.mano.bazas.length > 0;
  return (
    <Mesa
      vista={vistaDe(estado, YO)}
      ajustes={ajustes}
      enPausa={enPausa}
      cambios={[false, () => {}]}
      alJugar={(accion) => setEstado(aplicar(estado, accion))}
      alRepartir={() => {}}
      alSalir={salir}
      salidas={[]}
      alAyudar={setAyuda}
      practica={{ quieto: empezada && !(estado.turno === YO && estado.mano.cartas[YO]!.length > 1) }}
      guia={
        <Guia puntos={puntos}>
          {!terminada && !empezada && (
            <p>
              Quedan dos bazas. <strong>El del medio pierde, y sos vos.</strong> La última suma 10 puntos extra. ¿Qué carta
              tirás primero?
            </p>
          )}
          {!terminada && empezada && <p>A ver…</p>}
          {terminada && zafaste && (
            <>
              <p>
                <strong>Tito:</strong> ¡No! ¡Me dejaste en el medio!
              </p>
              <p>
                <strong>¡Zafaste!</strong> Se salvan el que más suma y el que menos suma. Pierde el del medio.
              </p>
            </>
          )}
          {terminada && !zafaste && (
            <>
              <p>
                <strong>Tito:</strong> Gracias, pibe. Las diez últimas son mías.
              </p>
              <p>
                <strong>Seguís en el medio.</strong> ¿Y si guardás el as para el final?
              </p>
            </>
          )}
          {terminada && (
            <div className="opciones">
              {!zafaste && (
                <button type="button" className="chico" onClick={otraVez}>
                  Probar de nuevo
                </button>
              )}
              <button type="button" className="chico" onClick={conCacho}>
                Jugar una mano con Don Cacho
              </button>
              <button type="button" className="chico" onClick={jugar}>
                Ya entendí, a jugar
              </button>
            </div>
          )}
        </Guia>
      }
    />
  );
}

/** La mano comentada: las cartas caen solas y vos tocás las que te marca Don Cacho. */
function ConCacho({ ajustes, salir, jugar, otraVez }: PropsDeMano & { otraVez: () => void }) {
  const [{ estado, n }, setPaso] = useState(() => ({ estado: manoComentada(), n: 0 }));
  /** Última jugada en la que ya tocaste "Seguir". */
  const [seguido, setSeguido] = useState(-1);
  const [dicho, setDicho] = useState('');
  const [ayuda, setAyuda] = useState(false);
  const factor = factorDe(ajustes);
  const enPausa = usePausa(estado, factor);
  useSonido(estado, ajustes);

  const ahora = momento(n);
  // Don Cacho habla cuando la mesa ya se ve quieta.
  const hablando = !enPausa && ahora !== null && (ahora.carta !== undefined || seguido < n);
  const terminada = n >= JUGADAS.length && !enPausa;
  const jugarPaso = () => setPaso({ estado: avanzar(estado, n), n: n + 1 });

  useEffect(() => {
    if (ahora && !enPausa) setDicho(ahora.dice);
  }, [n, enPausa]);

  useEffect(() => {
    if (enPausa || ayuda || hablando || n >= JUGADAS.length) return;
    const t = setTimeout(jugarPaso, RITMO * factor);
    return () => clearTimeout(t);
  }, [n, enPausa, ayuda, hablando, factor]);

  const pedida = hablando ? ahora.carta : undefined;
  return (
    <Mesa
      vista={vistaDe(estado, YO)}
      ajustes={ajustes}
      enPausa={enPausa}
      cambios={[false, () => {}]}
      alJugar={jugarPaso}
      alRepartir={() => {}}
      alSalir={salir}
      salidas={[]}
      alAyudar={setAyuda}
      practica={{ quieto: pedida === undefined, pedida }}
      guia={
        <Guia quien="Don Cacho" puntos={marcador(estado)}>
          {terminada ? (
            <>
              <p>
                Chela se salva por arriba y vos por abajo. Tito y Beto, al medio: pierden los dos. Ganaste casi sin levantar
                cartas. Eso es el Cabrero.
              </p>
              <div className="opciones">
                <button type="button" className="chico" onClick={jugar}>
                  Jugar en serio
                </button>
                <button type="button" className="chico" onClick={otraVez}>
                  Otra vez
                </button>
              </div>
            </>
          ) : (
            <>
              <p>{dicho}</p>
              {hablando && !ahora.carta && (
                <div className="opciones">
                  <button type="button" className="chico" onClick={() => setSeguido(n)}>
                    Seguir
                  </button>
                </div>
              )}
            </>
          )}
        </Guia>
      }
    />
  );
}

export function Practica({ ajustes, jugar, salir }: PropsDeMano) {
  const [etapa, setEtapa] = useState<'intro' | 'zafa' | 'cacho'>('intro');
  /** Cambiarlo vuelve a empezar la mano. */
  const [vuelta, setVuelta] = useState(0);
  const otraVez = () => setVuelta(vuelta + 1);
  const comun = { ajustes, salir, jugar, otraVez };
  if (etapa === 'intro') return <Introduccion seguir={() => setEtapa('zafa')} salir={salir} />;
  if (etapa === 'zafa') return <Zafa key={vuelta} {...comun} conCacho={() => setEtapa('cacho')} />;
  return <ConCacho key={vuelta} {...comun} />;
}
