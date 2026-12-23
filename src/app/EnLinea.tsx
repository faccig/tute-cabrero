/** Jugar con otras personas: entrar, sala de espera y la mesa que manda el servidor. */
import { useEffect, useRef, useState } from 'react';
import type { CantidadJugadores, LimiteDerrotas, Reglas, Vista } from '../motor';
import { codigoNuevo, conectar, type Conexion } from '../red/cliente';
import type { Aviso, Lugar, Motivo } from '../red/protocolo';
import { guardarEnLinea, leerEnLinea, type Ajustes } from './guardado';
import { Mesa, useCambios } from './Mesa';
import { Hoja, Opciones } from './Pantallas';
import { sonar } from './sonido';
import { Nombres } from './textos';
import { factorDe, usePausa } from './usePartida';

/** La dirección del servidor se fija al compilar. Sin ella no se ofrece jugar en línea. */
export const SERVIDOR: string = import.meta.env.VITE_SERVIDOR ?? '';

const ERRORES: Record<Exclude<Motivo, 'invalido'>, string> = {
  'no-existe': 'No hay ninguna mesa con ese código.',
  'codigo-ocupado': 'No se pudo abrir la mesa. Probá de nuevo.',
  llena: 'La mesa ya está completa.',
  empezada: 'Esa partida ya empezó.',
};

interface Ingreso {
  codigo: string;
  crear?: Reglas;
}

export function EnLinea({ ajustes, invitado, volver }: { ajustes: Ajustes; invitado: string; volver: () => void }) {
  const [guardado] = useState(leerEnLinea);
  const [nombre, setNombre] = useState(guardado.nombre);
  const [codigo, setCodigo] = useState(invitado || guardado.mesa);
  const [jugadores, setJugadores] = useState<CantidadJugadores>(4);
  const [derrotas, setDerrotas] = useState<LimiteDerrotas>(4);
  const [ingreso, setIngreso] = useState<Ingreso | null>(null);
  const [error, setError] = useState('');

  const entrar = (i: Ingreso) => {
    setError('');
    guardarEnLinea({ ...guardado, nombre, mesa: i.codigo });
    setIngreso(i);
  };

  if (ingreso) {
    return (
      <Sala
        ingreso={ingreso}
        nombre={nombre}
        ficha={guardado.ficha}
        ajustes={ajustes}
        fallar={(texto) => {
          setIngreso(null);
          setError(texto);
          guardarEnLinea({ ...guardado, nombre, mesa: '' });
        }}
        dejar={(olvidar) => {
          if (olvidar) guardarEnLinea({ ...guardado, nombre, mesa: '' });
          volver();
        }}
      />
    );
  }

  const falta = nombre.trim() === '';
  return (
    <Hoja titulo="Jugar con amigos" volver={volver}>
      {error && (
        <p className="nota" role="alert">
          {error}
        </p>
      )}
      <label className="campo">
        Tu nombre
        <input type="text" value={nombre} maxLength={12} autoComplete="nickname" onChange={(e) => setNombre(e.target.value)} />
      </label>
      <label className="campo">
        Código de la mesa
        <input
          type="text"
          value={codigo}
          maxLength={4}
          autoCapitalize="characters"
          autoComplete="off"
          onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
        />
      </label>
      <button type="button" disabled={falta || codigo.length !== 4} onClick={() => entrar({ codigo })}>
        Entrar a la mesa
      </button>
      {!invitado && (
        <>
          <h2>O armá una mesa</h2>
          <Opciones titulo="Jugadores" valor={jugadores} elegir={setJugadores} opciones={[[3, '3'], [4, '4'], [5, '5']]} />
          <Opciones titulo="Derrotas para quedar afuera" valor={derrotas} elegir={setDerrotas} opciones={[[2, '2'], [3, '3'], [4, '4']]} />
          <button type="button" disabled={falta} onClick={() => entrar({ codigo: codigoNuevo(), crear: { jugadores, derrotas } })}>
            Crear mesa
          </button>
        </>
      )}
    </Hoja>
  );
}

type EnPartida = Extract<Aviso, { tipo: 'partida' }>;

interface PropsSala {
  ingreso: Ingreso;
  nombre: string;
  ficha: string;
  ajustes: Ajustes;
  fallar: (texto: string) => void;
  dejar: (olvidar: boolean) => void;
}

function Sala({ ingreso, nombre, ficha, ajustes, fallar, dejar }: PropsSala) {
  const conexion = useRef<Conexion | null>(null);
  const [aviso, setAviso] = useState<Exclude<Aviso, { tipo: 'error' }> | null>(null);
  /** Jugadas que llegaron y todavía no se mostraron, para que cada una se llegue a ver. */
  const [cola, setCola] = useState<{ vista: Vista; numero: number }[]>([]);
  const [limite, setLimite] = useState<number | null>(null);
  const [cortado, setCortado] = useState(false);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    conexion.current = conectar({
      servidor: SERVIDOR,
      ...ingreso,
      nombre,
      ficha,
      alCorte: setCortado,
      alAviso: (a) => {
        if (a.tipo === 'error') {
          if (a.motivo !== 'invalido') fallar(ERRORES[a.motivo]);
          return;
        }
        setAviso(a);
        if (a.tipo === 'sala') return setCola([]);
        setLimite(a.quedan === null ? null : Date.now() + a.quedan);
        setCola((c) => {
          const ultima = c[c.length - 1];
          const nueva = { vista: a.vista, numero: a.numero };
          if (ultima && JSON.stringify(ultima) === JSON.stringify(nueva)) return c;
          // Si se juntaron muchas (la pantalla estaba apagada), se salta al presente.
          return c.length > 4 ? [nueva] : [...c, nueva];
        });
      },
    });
    return () => conexion.current?.cerrar();
    // La conexión es una sola por ingreso.
  }, [ingreso]);

  const vista = cola[0]?.vista ?? null;
  const numero = cola[0]?.numero ?? 1;
  const enPausa = usePausa(vista, factorDe(ajustes));
  const cambios = useCambios(vista, numero);

  useEffect(() => {
    if (cola.length > 1 && !enPausa && !cambios[0]) setCola((c) => c.slice(1));
  }, [cola, enPausa, cambios[0]]);

  useEffect(() => {
    if (!vista) return;
    setListo(false);
    if (ajustes.sonido) sonar(vista.eventos);
  }, [vista]);

  const mandar: Conexion['mandar'] = (p) => conexion.current?.mandar(p);
  const irse = () => dejar(false);

  if (!aviso || (aviso.tipo === 'partida' && !vista)) {
    return (
      <Hoja titulo="Conectando…" volver={irse}>
        <p>{cortado ? 'No hay respuesta del servidor. Sigo probando.' : 'Un momento.'}</p>
      </Hoja>
    );
  }

  if (aviso.tipo === 'sala') {
    return (
      <SalaDeEspera
        codigo={ingreso.codigo}
        aviso={aviso}
        empezar={() => mandar({ tipo: 'empezar' })}
        salir={() => {
          mandar({ tipo: 'salir' });
          dejar(true);
        }}
      />
    );
  }

  const partida: EnPartida = aviso;
  const nombres = partida.lugares.map((l: Lugar, i) => (i === 0 ? 'Vos' : l.nombre));
  const alDia = cola.length === 1;
  const revancha = alDia ? partida.revancha : undefined;
  const pedida = revancha?.[0] === true;
  const quieren = nombres.flatMap((_, i) => (i > 0 && revancha?.[i] ? [i] : []));
  const salidas = [
    ...(revancha
      ? [
          {
            texto: pedida ? 'Esperando a los demás…' : 'Revancha',
            accion: () => mandar({ tipo: 'revancha' }),
            apagado: pedida,
          },
        ]
      : []),
    {
      texto: 'Salir de la mesa',
      accion: () => {
        mandar({ tipo: 'salir' });
        dejar(true);
      },
    },
  ];

  return (
    <Nombres.Provider value={nombres}>
      <Mesa
        key={numero}
        vista={vista!}
        ajustes={ajustes}
        enPausa={enPausa || !alDia}
        cambios={cambios}
        alJugar={(jugada) => mandar({ tipo: 'jugada', jugada })}
        alRepartir={() => {
          setListo(true);
          mandar({ tipo: 'seguir' });
        }}
        alSalir={irse}
        salidas={salidas}
        esperando={listo}
        sinSenal={partida.lugares.map((l) => !l.conectado)}
        limite={limite}
        revancha={
          revancha && { quieren, pedida, limite: quieren.length > 0 || pedida ? limite : null }
        }
      />
      {cortado && (
        <p className="corte" role="alert">
          Se cortó la conexión. Reconectando…
        </p>
      )}
    </Nombres.Provider>
  );
}

function SalaDeEspera(props: {
  codigo: string;
  aviso: Extract<Aviso, { tipo: 'sala' }>;
  empezar: () => void;
  salir: () => void;
}) {
  const { codigo, aviso } = props;
  const [copiado, setCopiado] = useState(false);
  const libres = aviso.reglas.jugadores - aviso.lugares.length;
  const link = `${location.origin}${location.pathname}?mesa=${codigo}`;

  const invitar = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: 'Tute Cabrero', url: link });
      await navigator.clipboard.writeText(link);
      setCopiado(true);
    } catch {
      /* canceló, o el navegador no deja: queda el link a la vista */
    }
  };

  return (
    <Hoja titulo={`Mesa ${codigo}`}>
      <button type="button" className="secundario" onClick={invitar}>
        {copiado ? 'Link copiado' : 'Invitar'}
      </button>
      <p className="link">{link}</p>
      <ul aria-label="En la mesa">
        {aviso.lugares.map((l) => (
          <li key={l.nombre}>
            {l.nombre}
            {!l.conectado && ' (sin señal)'}
          </li>
        ))}
      </ul>
      <p>
        Partida de {aviso.reglas.jugadores}, a {aviso.reglas.derrotas} derrotas.
        {libres > 0 && ` Si ${libres === 1 ? 'no llega nadie más, el lugar libre lo ocupa' : `no llega nadie más, los ${libres} lugares libres los ocupa`} el sistema.`}
      </p>
      {aviso.anfitrion ? (
        <button type="button" onClick={props.empezar}>
          Empezar
        </button>
      ) : (
        <p className="nota">Esperando que empiece quien armó la mesa.</p>
      )}
      <button type="button" className="secundario" onClick={props.salir}>
        Salir
      </button>
    </Hoja>
  );
}
