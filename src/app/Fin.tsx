/** Resumen de la mano y del partido. */
import type { Vista } from '../motor';
import { lista, MOTIVOS, nombreDeCanto, useNombre, YO } from './textos';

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
              <th scope="row">{nombreDe(a)}</th>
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
}

export function FinDePartido({ vista, salidas }: { vista: Vista; salidas: Salida[] }) {
  const nombreDe = useNombre();
  const gane = vista.ganadores?.includes(YO);
  return (
    <div className="velo">
      <div className="papel" role="dialog" aria-label="Fin del partido">
        <h2>{gane ? '¡Ganaste!' : 'Quedaste afuera'}</h2>
        {vista.ganadores && <p>Ganaron el partido: {lista(vista.ganadores, nombreDe)}.</p>}
        <Planilla vista={vista} />
        {salidas.map((s) => (
          <button key={s.texto} type="button" onClick={s.accion}>
            {s.texto}
          </button>
        ))}
      </div>
    </div>
  );
}
