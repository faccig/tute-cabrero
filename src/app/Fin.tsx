/** Resumen de la mano y del partido. */
import { useEffect, useState } from 'react';
import type { Vista } from '../motor';
import { lista, MOTIVOS, nombreDeCanto, papelEnLaMano, useNombre, YO } from './textos';

function Planilla({ vista }: { vista: Vista }) {
  const { resultado, mano } = vista;
  const nombreDe = useNombre();
  if (!resultado) return null;
  return (
    <>
      <p className="motivo">
        {MOTIVOS[resultado.motivo]}{' '}
        {resultado.perdedores.length === 1 && resultado.perdedores[0] === YO
          ? 'Perdiste la mano.'
          : `Pierde${resultado.perdedores.length > 1 ? 'n' : ''}: ${lista(resultado.perdedores, nombreDe)}.`}
      </p>
      <table>
        <thead>
          <tr>
            <th>Jugador</th>
            <th>Puntos</th>
            <th>Cantos</th>
            <th>Derrotas</th>
          </tr>
        </thead>
        <tbody>
          {mano.activos.map((a) => (
            <tr key={a} className={resultado.perdedores.includes(a) ? 'perdio' : ''}>
              <th scope="row">
                {nombreDe(a)}
                <small className="papel-en-mano">{papelEnLaMano(resultado, a)}</small>
              </th>
              <td>{resultado.puntos[a] ?? 'sin bazas'}</td>
              <td>
                {mano.cantos
                  .filter((c) => c.jugador === a)
                  .map(nombreDeCanto)
                  .join(', ') || '—'}
              </td>
              <td>
                {vista.jugadores[a]!.derrotas}/{vista.reglas.derrotas}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {resultado.eliminados.length > 0 && <p>Afuera: {lista(resultado.eliminados, nombreDe)}.</p>}
      {resultado.vaADesempate && <p>Quedaron todos al límite: se juega una vuelta de desempate.</p>}
    </>
  );
}

export function FinDeMano({ vista, alSeguir, esperando }: { vista: Vista; alSeguir: () => void; esperando?: boolean }) {
  return (
    <div className="velo">
      <div className="papel" role="dialog" aria-label="Fin de la mano">
        <h2>Fin de la mano</h2>
        <Planilla vista={vista} />
        <button type="button" onClick={alSeguir} disabled={esperando}>
          {esperando ? 'Esperando a los demás…' : 'Repartir'}
        </button>
      </div>
    </div>
  );
}

export interface Salida {
  texto: string;
  accion: () => void;
  apagado?: boolean;
}

/** Solo en línea, cuando se puede pedir revancha. */
export interface Revancha {
  /** Los demás que ya la pidieron. */
  quieren: number[];
  /** La pediste vos. */
  pedida: boolean;
  /** Hora a la que arranca igual; null si nadie la pidió. */
  limite: number | null;
}

function AvisoDeRevancha({ quieren, pedida, limite }: Revancha) {
  const nombreDe = useNombre();
  const [ahora, setAhora] = useState(Date.now);
  useEffect(() => {
    setAhora(Date.now());
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [limite]);
  if (limite === null) return null;
  const segundos = Math.max(0, Math.ceil((limite - ahora) / 1000));
  return (
    <p className="nota" role="status">
      {quieren.length > 0 && `${lista(quieren, nombreDe)} ${quieren.length > 1 ? 'quieren' : 'quiere'} revancha. `}
      {pedida ? 'Arranca' : 'El partido nuevo arranca'} en {segundos} s como mucho.
    </p>
  );
}

export function FinDePartido({ vista, salidas, revancha }: { vista: Vista; salidas: Salida[]; revancha?: Revancha }) {
  const nombreDe = useNombre();
  const gane = vista.ganadores?.includes(YO);
  return (
    <div className="velo">
      <div className="papel" role="dialog" aria-label="Fin del partido">
        <h2>{gane ? '¡Ganaste!' : 'Quedaste afuera'}</h2>
        {vista.ganadores && <p>Ganaron el partido: {lista(vista.ganadores, nombreDe)}.</p>}
        <Planilla vista={vista} />
        {revancha && <AvisoDeRevancha {...revancha} />}
        {salidas.map((s) => (
          <button key={s.texto} type="button" onClick={s.accion} disabled={s.apagado}>
            {s.texto}
          </button>
        ))}
      </div>
    </div>
  );
}
