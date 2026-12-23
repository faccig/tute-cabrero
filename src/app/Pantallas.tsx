/** Inicio, nuevo partido, reglas y ajustes. */
import { useState, type ReactNode } from 'react';
import type { CantidadJugadores, LimiteDerrotas, Reglas } from '../motor';
import { IconoPalo } from './Cartas';
import type { Ajustes } from './guardado';

export function Hoja({ titulo, volver, children }: { titulo: string; volver?: () => void; children: ReactNode }) {
  return (
    <main className="menu">
      <div className="papel">
        <h1>{titulo}</h1>
        {children}
        {volver && (
          <button type="button" className="secundario" onClick={volver}>
            Volver
          </button>
        )}
      </div>
    </main>
  );
}

interface InicioProps {
  hayPartido: boolean;
  continuar: () => void;
  enLinea: boolean;
  ir: (p: 'nuevo' | 'reglas' | 'ajustes' | 'amigos') => void;
}

export function Inicio({ hayPartido, continuar, enLinea, ir }: InicioProps) {
  return (
    <Hoja titulo="Tute Cabrero">
      <p className="palos">
        {(['oro', 'copa', 'espada', 'basto'] as const).map((p) => (
          <IconoPalo key={p} palo={p} tam={40} />
        ))}
      </p>
      {hayPartido && (
        <button type="button" onClick={continuar}>
          Continuar partido
        </button>
      )}
      <button type="button" onClick={() => ir('nuevo')}>
        Jugar
      </button>
      {enLinea && (
        <button type="button" onClick={() => ir('amigos')}>
          Jugar con amigos
        </button>
      )}
      <button type="button" className="secundario" onClick={() => ir('reglas')}>
        Reglas
      </button>
      <button type="button" className="secundario" onClick={() => ir('ajustes')}>
        Ajustes
      </button>
    </Hoja>
  );
}

export function Opciones<T extends number | string | boolean>(props: {
  titulo: string;
  opciones: [T, string][];
  valor: T;
  elegir: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend>{props.titulo}</legend>
      {props.opciones.map(([v, texto]) => (
        <label key={texto}>
          <input type="radio" name={props.titulo} checked={props.valor === v} onChange={() => props.elegir(v)} />
          <span>{texto}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function NuevoPartido({ empezar, volver, pisa }: { empezar: (r: Reglas) => void; volver: () => void; pisa: boolean }) {
  const [jugadores, setJugadores] = useState<CantidadJugadores>(4);
  const [derrotas, setDerrotas] = useState<LimiteDerrotas>(4);
  return (
    <Hoja titulo="Nuevo partido" volver={volver}>
      <Opciones titulo="Jugadores" valor={jugadores} elegir={setJugadores} opciones={[[3, '3'], [4, '4'], [5, '5']]} />
      <Opciones titulo="Derrotas para quedar afuera" valor={derrotas} elegir={setDerrotas} opciones={[[2, '2'], [3, '3'], [4, '4']]} />
      {pisa && <p className="nota">El partido que tenés empezado se pierde.</p>}
      <button type="button" onClick={() => empezar({ jugadores, derrotas })}>
        Empezar
      </button>
    </Hoja>
  );
}

export function PantallaAjustes({ ajustes, cambiar, volver }: { ajustes: Ajustes; cambiar: (a: Ajustes) => void; volver: () => void }) {
  return (
    <Hoja titulo="Ajustes" volver={volver}>
      <Opciones
        titulo="Velocidad"
        valor={ajustes.velocidad}
        elegir={(velocidad) => cambiar({ ...ajustes, velocidad })}
        opciones={[['normal', 'Normal'], ['rapida', 'Rápida']]}
      />
      <Opciones
        titulo="Sonido"
        valor={ajustes.sonido}
        elegir={(sonido) => cambiar({ ...ajustes, sonido })}
        opciones={[[true, 'Sí'], [false, 'No']]}
      />
    </Hoja>
  );
}

export function PantallaReglas({ volver }: { volver: () => void }) {
  return (
    <Hoja titulo="Reglas" volver={volver}>
      <div className="texto">
        <h2>Cartas</h2>
        <p>Mazo español de 40. De mayor a menor: as, 3, rey, caballo, sota, 7, 6, 5, 4, 2.</p>
        <p>Puntos: as 11, tres 10, rey 4, caballo 3, sota 2.</p>
        <h2>Bazas</h2>
        <p>Si tenés el palo de salida y podés matar, tenés que matar. Si no tenés el palo y tenés un triunfo que mata, tenés que tirarlo. La última baza suma 10.</p>
        <h2>Cantos</h2>
        <p>Rey y caballo de triunfo valen 40; de otro palo, 20. Se canta después de ganar una baza, uno por vez. Los cuatro reyes o los cuatro caballos son tute: ganás la mano.</p>
        <h2>Quién pierde</h2>
        <p>Cuentan los que hicieron al menos una baza. Con dos, pierde el de menos puntos. Con tres o más, pierden los del medio. Si hay empate sin nadie en el medio, pierden todos los que hicieron bazas.</p>
        <p>Capote: pierden los demás, salvo que quien lo hizo haya cantado; ahí pierde solo esa persona.</p>
        <h2>El partido</h2>
        <p>Cada mano perdida es una derrota. Al llegar al límite quedás afuera. Termina cuando quedan menos de tres.</p>
        <p>
          Basado en el <a href="https://tute.com.ar/reglamento.html" target="_blank" rel="noreferrer">reglamento de tute.com.ar</a>.
        </p>
      </div>
    </Hoja>
  );
}
