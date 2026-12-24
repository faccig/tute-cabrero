/** Jugar con otras personas: entrar, sala de espera y la mesa que manda el servidor. */
import { useEffect, useRef, useState } from 'react';
import type { CantidadJugadores, Carta, LimiteDerrotas, Reglas, Vista } from '../motor';
import { conCartaTirada } from '../red/anticipo';
import { codigoNuevo, conectar, type Conexion } from '../red/cliente';
import type { Aviso, Lugar, Motivo } from '../red/protocolo';
import { guardarEnLinea, leerEnLinea, type Ajustes } from './guardado';
import { Mesa, useCambios } from './Mesa';
import { Hoja, Opciones } from './Pantallas';
import { Ayuda } from './Reglas';
import { sonar } from './sonido';
import { Nombres } from './textos';
import type { SalaAbierta } from '../red/vestibulo';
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
  /** Se eligió de la lista de salas abiertas. */
  deLista?: boolean;
}

/** Las salas abiertas, preguntadas cada pocos segundos. null mientras no contesta. */
function useSalas(activo: boolean): SalaAbierta[] | null {
  const [salas, setSalas] = useState<SalaAbierta[] | null>(null);
  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    const pedir = async () => {
      if (document.hidden) return;
      try {
        const respuesta = await fetch(`${SERVIDOR.replace(/^ws/, 'http')}/salas`);
        const { salas } = (await respuesta.json()) as { salas: SalaAbierta[] };
        if (vigente) setSalas(salas);
      } catch {
        /* sin señal: queda la última lista */
      }
    };
    void pedir();
    const reloj = setInterval(pedir, 3000);
    return () => {
      vigente = false;
      clearInterval(reloj);
    };
  }, [activo]);
  return salas;
}

export function EnLinea({ ajustes, invitado, volver }: { ajustes: Ajustes; invitado: string; volver: () => void }) {
  const [guardado] = useState(leerEnLinea);
  const [nombre, setNombre] = useState(guardado.nombre);
  const [codigo, setCodigo] = useState(invitado || guardado.mesa);
  const [jugadores, setJugadores] = useState<CantidadJugadores>(4);
  const [derrotas, setDerrotas] = useState<LimiteDerrotas>(4);
  const [ingreso, setIngreso] = useState<Ingreso | null>(null);
  const [error, setError] = useState('');
  const salas = useSalas(!ingreso && !invitado);
  const [reglas, setReglas] = useState(false);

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
    <Hoja titulo="Jugar en línea" volver={volver}>
      {invitado && (
        <button type="button" className="enlace" onClick={() => setReglas(true)}>
          ¿Cómo se juega?
        </button>
      )}
      {reglas && <Ayuda completas cerrar={() => setReglas(false)} />}
      {error && (
        <p className="nota" role="alert">
          {error}
        </p>
      )}
      <label className="campo">
        Tu nombre
        <input type="text" value={nombre} maxLength={12} autoComplete="nickname" onChange={(e) => setNombre(e.target.value)} />
      </label>
      {!invitado && (
        <>
          <h2>Salas abiertas</h2>
          {!salas && <p className="nota">Buscando salas…</p>}
          {salas && (
            <ul className="salas" aria-label="Salas abiertas">
              {[...salas]
                .filter((s) => s.personas < s.jugadores)
                .sort((a, b) => a.jugadores - b.jugadores || b.personas - a.personas)
                .map((s) => (
                  <li key={s.codigo}>
                    <span>
                      <b>Sala de {s.jugadores}</b>
                      <small>
                        {s.personas} {s.personas === 1 ? 'persona' : 'personas'}, {s.jugadores - s.personas} del sistema
                      </small>
                    </span>
                    <button
                      type="button"
                      disabled={falta}
                      aria-label={`Sumarme a la sala de ${s.jugadores}`}
                      onClick={() => entrar({ codigo: s.codigo, deLista: true })}
                    >
                      Sumarme
                    </button>
                  </li>
                ))}
            </ul>
          )}
          {falta && <p className="nota">Escribí tu nombre para sumarte.</p>}
          <h2>Con amigos</h2>
        </>
      )}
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
          <h2>O armá una mesa privada</h2>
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
  /** La carta que acabás de tocar, sobre qué vista, hasta que el servidor conteste. */
  const [tirada, setTirada] = useState<{ carta: Carta; sobre: Vista } | null>(null);
  /** La última carta que ya sonó al tocarla. */
  const sonada = useRef<Carta | null>(null);

  useEffect(() => {
    conexion.current = conectar({
      servidor: SERVIDOR,
      ...ingreso,
      nombre,
      ficha,
      alCorte: (si) => {
        setCortado(si);
        // La jugada pudo perderse en el camino: se muestra lo último que confirmó el servidor.
        if (si) setTirada(null);
      },
      alAviso: (a) => {
        if (a.tipo === 'error') {
          setTirada(null);
          if (a.motivo === 'no-existe' && ingreso.deLista) fallar('Esa sala ya no está. Elegí otra.');
          else if (a.motivo !== 'invalido') fallar(ERRORES[a.motivo]);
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
    if (ajustes.sonido) sonar(vista.eventos.filter((e) => !(e.tipo === 'carta' && e.carta === sonada.current)));
    sonada.current = null;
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
        vista={tirada?.sobre === vista ? conCartaTirada(vista!, tirada.carta) : vista!}
        ajustes={ajustes}
        enPausa={enPausa || !alDia}
        cambios={cambios}
        alJugar={(jugada) => {
          mandar({ tipo: 'jugada', jugada });
          if (jugada.tipo !== 'jugar' || cortado) return;
          setTirada({ carta: jugada.carta, sobre: vista! });
          sonada.current = jugada.carta;
          if (ajustes.sonido) sonar([{ tipo: 'carta', jugador: 0, carta: jugada.carta }]);
        }}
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

/** Segundos que faltan para empezar, a partir de los milisegundos que manda el servidor. */
function useCuenta(faltan: number | null): number | null {
  const [quedan, setQuedan] = useState<number | null>(null);
  useEffect(() => {
    if (faltan === null) return setQuedan(null);
    const limite = Date.now() + faltan;
    const marcar = () => setQuedan(Math.max(1, Math.ceil((limite - Date.now()) / 1000)));
    marcar();
    const reloj = setInterval(marcar, 200);
    return () => clearInterval(reloj);
  }, [faltan]);
  return faltan === null ? null : (quedan ?? Math.ceil(faltan / 1000));
}

function SalaDeEspera(props: {
  codigo: string;
  aviso: Extract<Aviso, { tipo: 'sala' }>;
  empezar: () => void;
  salir: () => void;
}) {
  const { codigo, aviso } = props;
  const [copiado, setCopiado] = useState(false);
  const cuenta = useCuenta(aviso.arranca);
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
    <Hoja titulo={aviso.publica ? `Sala de ${aviso.reglas.jugadores}` : `Mesa ${codigo}`}>
      <button type="button" className="secundario" onClick={invitar}>
        {copiado ? 'Link copiado' : 'Invitar'}
      </button>
      <p className="link">{link}</p>
      <ul aria-label="En la mesa">
        {aviso.lugares.map((l) => (
          <li key={l.nombre}>
            {l.nombre}
            {l.sistema && ' (sistema)'}
            {!l.conectado && ' (sin señal)'}
          </li>
        ))}
      </ul>
      <p>
        Partida de {aviso.reglas.jugadores}, a {aviso.reglas.derrotas} derrotas.
        {aviso.publica && ' Quien se sume ocupa un lugar del sistema.'}
        {!aviso.publica && libres > 0 && ` Si ${libres === 1 ? 'no llega nadie más, el lugar libre lo ocupa' : `no llega nadie más, los ${libres} lugares libres los ocupa`} el sistema.`}
      </p>
      {cuenta !== null ? (
        <p className="cuenta" role="status">
          Empieza en {cuenta}…
        </p>
      ) : aviso.anfitrion || aviso.publica ? (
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
