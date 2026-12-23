/** Resumen de la mano y del partido. */
import type { Vista } from '../motor';
import { lista, MOTIVOS, nombreDe, nombreDeCanto, YO } from './textos';

function Planilla({ vista }: { vista: Vista }) {
  const { resultado, mano } = vista;
  if (!resultado) return null;
  return (
    <>
      <p className="motivo">
        {MOTIVOS[resultado.motivo]}{' '}
        {resultado.perdedores.length === 1 && resultado.perdedores[0] === YO
          ? 'Perdiste la mano.'
          : `Pierde${resultado.perdedores.length > 1 ? 'n' : ''}: ${lista(resultado.perdedores)}.`}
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
      {resultado.eliminados.length > 0 && <p>Afuera: {lista(resultado.eliminados)}.</p>}
      {resultado.vaADesempate && <p>Quedaron todos al límite: se juega una vuelta de desempate.</p>}
    </>
  );
}

export function FinDeMano({ vista, alSeguir }: { vista: Vista; alSeguir: () => void }) {
  return (
    <div className="velo">
      <div className="papel" role="dialog" aria-label="Fin de la mano">
        <h2>Fin de la mano</h2>
        <Planilla vista={vista} />
        <button type="button" onClick={alSeguir}>
          Repartir
        </button>
      </div>
    </div>
  );
}

export function FinDePartido({ vista, alTerminar }: { vista: Vista; alTerminar: () => void }) {
  const gane = vista.ganadores?.includes(YO);
  return (
    <div className="velo">
      <div className="papel" role="dialog" aria-label="Fin del partido">
        <h2>{gane ? '¡Ganaste!' : 'Quedaste afuera'}</h2>
        {vista.ganadores && <p>Ganaron el partido: {lista(vista.ganadores)}.</p>}
        <Planilla vista={vista} />
        <button type="button" onClick={alTerminar}>
          Jugar de nuevo
        </button>
      </div>
    </div>
  );
}
