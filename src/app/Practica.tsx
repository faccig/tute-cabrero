/**
 * La práctica guiada: la mesa de verdad con cartas preparadas. Las reglas las
 * pone el motor, así que lo que se puede tocar es lo mismo que en un partido.
 * No toca el partido guardado.
 */
import { useEffect, useRef, useState } from 'react';
import { aplicar, crearPartido, vistaDe, type Carta, type Estado, type Jugada } from '../motor';
import type { Ajustes } from './guardado';
import { Mesa } from './Mesa';
import { Hoja } from './Pantallas';
import { sonar } from './sonido';
import { YO } from './textos';
import { factorDe, usePausa } from './usePartida';

interface Paso {
  titulo: string;
  consigna: string;
  logrado: string;
  mias: Carta[];
  /** Lo que ya está en la mesa cuando te toca. */
  enMesa?: [asiento: number, carta: Carta][];
  /** Lo que tiran los demás después de vos. */
  despues?: Carta[];
  /** Si el paso pide una carta en particular. */
  pedida?: Carta;
  cantar?: boolean;
}

export const PASOS: Paso[] = [
  {
    titulo: 'Las cartas',
    consigna:
      'El triunfo es oro. De más fuerte a menos: as, 3, rey, caballo, sota, 7, 6, 5, 4, 2. Salí con el as de copa: tocalo dos veces.',
    logrado: 'Ganaste la baza y sumaste 24 puntos: el as vale 11, el 3 vale 10 y el caballo 3.',
    mias: ['copa-1', 'copa-4', 'basto-5'],
    despues: ['copa-3', 'copa-11', 'copa-2'],
    pedida: 'copa-1',
  },
  {
    titulo: 'Seguir y matar',
    consigna:
      'Salieron con la sota de copa. Hay que seguir el palo y, si podés, matar. Probá tocar las cartas apagadas para ver por qué no van.',
    logrado: 'Tu rey le gana a la sota. Si no hubieras tenido con qué ganarle, tirabas cualquier copa.',
    mias: ['copa-12', 'copa-4', 'oro-7', 'basto-1'],
    enMesa: [
      [1, 'copa-10'],
      [2, 'copa-6'],
      [3, 'copa-2'],
    ],
  },
  {
    titulo: 'El triunfo',
    consigna: 'Salieron con espada y no tenés ninguna. Si tenés un triunfo que gane, tenés que tirarlo.',
    logrado: 'Tu 4 de oro le ganó a su rey: cualquier triunfo le gana a los otros palos.',
    mias: ['oro-4', 'copa-1', 'basto-12'],
    enMesa: [
      [1, 'espada-11'],
      [2, 'espada-12'],
      [3, 'espada-5'],
    ],
  },
  {
    titulo: 'Cantar',
    consigna:
      'Acabás de ganar una baza y tenés rey y caballo de oro, el triunfo. Antes de salir, tocá el botón para cantar.',
    logrado:
      'Las cuarenta suman 40 puntos. Con otro palo son las veinte. Y con los cuatro reyes o los cuatro caballos cantás tute y ganás la mano.',
    mias: ['oro-12', 'oro-11', 'copa-5'],
    cantar: true,
  },
];

/** El estado del motor para un paso. */
export function estadoDe(paso: Paso): Estado {
  const e = crearPartido({ jugadores: 4, derrotas: 4 }, 1);
  const mesa = (paso.enMesa ?? []).map(([jugador, carta]) => ({ jugador, carta }));
  // A los rivales solo se les conocen las cartas que van a tirar; el resto es relleno.
  const relleno: Carta[] = ['basto-2', 'basto-4', 'basto-6', 'basto-7'];
  const cartas = [1, 2, 3].map((a, i) => {
    const tira = paso.despues?.[i];
    const cuantas = paso.mias.length - (mesa.some((j) => j.jugador === a) ? 1 : 0);
    return [...(tira ? [tira] : []), ...relleno].slice(0, cuantas);
  });
  e.mano = {
    ...e.mano,
    mano: mesa.length > 0 ? 1 : YO,
    repartidor: mesa.length > 0 ? YO : 3,
    triunfo: 'oro',
    cartas: [paso.mias, ...cartas],
    sobrante: null,
    muestra: null,
    cambios: [],
    mesa,
    bazas: [],
    cantos: [],
    puedeCantar: paso.cantar === true,
  };
  e.turno = YO;
  e.eventos = [];
  return e;
}

/** La jugada del rival que sigue, según el guion. */
function delRival(e: Estado, paso: Paso): Jugada | null {
  const { turno } = e;
  if (turno === null || turno === YO || e.mano.bazas.length > 0) return null;
  return { tipo: 'jugar', jugador: turno, carta: paso.despues![turno - 1]! };
}

function PasoEnLaMesa({ indice, ajustes, seguir, salir }: { indice: number; ajustes: Ajustes; seguir: () => void; salir: () => void }) {
  const paso = PASOS[indice]!;
  const [estado, setEstado] = useState(() => estadoDe(paso));
  const factor = factorDe(ajustes);
  const enPausa = usePausa(estado, factor);
  const sonado = useRef(estado);
  const listo = paso.cantar ? estado.mano.cantos.length > 0 : estado.mano.bazas.length > 0;

  useEffect(() => {
    if (sonado.current !== estado && ajustes.sonido) sonar(estado.eventos);
    sonado.current = estado;
  }, [estado, ajustes.sonido]);

  useEffect(() => {
    const jugada = delRival(estado, paso);
    if (!jugada || enPausa) return;
    const t = setTimeout(() => setEstado(aplicar(estado, jugada)), 750 * factor);
    return () => clearTimeout(t);
  }, [estado, paso, enPausa, factor]);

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
      practica={{ pedida: paso.pedida, terminada: listo }}
      guia={
        <div className="guia" role="region" aria-label="Práctica">
          <p>
            <strong>
              {indice + 1} de {PASOS.length + 1} · {paso.titulo}.
            </strong>{' '}
            <span role="status">{listo ? paso.logrado : paso.consigna}</span>
          </p>
          {listo && !enPausa && (
            <button type="button" className="chico" onClick={seguir}>
              Siguiente
            </button>
          )}
        </div>
      }
    />
  );
}

const PREGUNTAS = [
  {
    puntos: ['Vos 60', 'Tito 40', 'Chela 30', 'Beto sin bazas'],
    opciones: ['Tito', 'Chela', 'Beto'],
    correcta: 'Tito',
    porque:
      'Cuentan los tres que hicieron bazas y pierde el del medio. Beto se salva y no ocupa el lugar de quien ganó a menos.',
  },
  {
    puntos: ['Vos 60', 'Tito 60', 'Chela 10', 'Beto sin bazas'],
    opciones: ['Solo Chela', 'Vos, Tito y Chela', 'Beto'],
    correcta: 'Vos, Tito y Chela',
    porque: 'Con un empate y nadie en el medio, pierden todos los que hicieron bazas.',
  },
];

function QuienPierde({ jugar, salir }: { jugar: () => void; salir: () => void }) {
  const [n, setN] = useState(0);
  const [elegida, setElegida] = useState('');
  const pregunta = PREGUNTAS[n];
  const titulo = `${PASOS.length + 1} de ${PASOS.length + 1} · Quién pierde`;

  if (!pregunta) {
    return (
      <Hoja titulo="¡Listo!">
        <p>Capote es llevarse todas las bazas: pierden los demás, salvo que quien lo hizo haya cantado.</p>
        <p>Cada mano perdida es una derrota. Al llegar al límite quedás afuera, y el partido termina cuando quedan menos de tres.</p>
        <button type="button" onClick={jugar}>
          Jugar de verdad
        </button>
        <button type="button" className="secundario" onClick={salir}>
          Volver al inicio
        </button>
      </Hoja>
    );
  }

  const acerto = elegida === pregunta.correcta;
  return (
    <Hoja titulo="¿Quién pierde?" volver={salir}>
      <p className="nota">{titulo}</p>
      <ul className="puntos" aria-label="Puntos de la mano">
        {pregunta.puntos.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      {pregunta.opciones.map((o) => (
        <button key={o} type="button" className="secundario" aria-pressed={elegida === o} onClick={() => setElegida(o)}>
          {o}
        </button>
      ))}
      {elegida && (
        <p className="motivo" role="status">
          {acerto ? '¡Bien! ' : 'No. Probá otra vez. '}
          {acerto && pregunta.porque}
        </p>
      )}
      {acerto && (
        <button
          type="button"
          onClick={() => {
            setElegida('');
            setN(n + 1);
          }}
        >
          Siguiente
        </button>
      )}
    </Hoja>
  );
}

export function Practica({ ajustes, jugar, salir }: { ajustes: Ajustes; jugar: () => void; salir: () => void }) {
  const [indice, setIndice] = useState(0);
  if (indice >= PASOS.length) return <QuienPierde jugar={jugar} salir={salir} />;
  return <PasoEnLaMesa key={indice} indice={indice} ajustes={ajustes} seguir={() => setIndice(indice + 1)} salir={salir} />;
}
