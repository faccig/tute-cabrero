/** El reglamento completo y el resumen que se abre desde la mesa. */
import { useState, type ReactNode } from 'react';

interface Seccion {
  id: string;
  titulo: string;
  cuerpo: ReactNode;
}

const SECCIONES: Seccion[] = [
  {
    id: 'objetivo',
    titulo: 'El objetivo',
    cuerpo: (
      <p>
        Se juega de a 3, 4 o 5, cada uno por su cuenta. En cada mano pierde al menos una persona. No se trata de ganar
        siempre: se trata de no quedar entre los que pierden. Con tres o más en juego, eso es hacer más puntos que todos o
        menos que todos.
      </p>
    ),
  },
  {
    id: 'cartas',
    titulo: 'Las cartas',
    cuerpo: (
      <>
        <p>Mazo español de 40. De la más fuerte a la más débil: as, 3, rey, caballo, sota, 7, 6, 5, 4, 2.</p>
        <p>Puntos: el as vale 11, el 3 vale 10, el rey 4, el caballo 3 y la sota 2. Las demás no valen puntos.</p>
      </>
    ),
  },
  {
    id: 'reparto',
    titulo: 'El reparto',
    cuerpo: (
      <>
        <p>
          De a 3 son 13 cartas cada uno y sobra una. De a 4 son 10 y de a 5 son 8. Si quedan menos personas en juego, vale
          el reparto de las que quedan.
        </p>
        <p>
          El triunfo es el palo que mata a los demás. En la primera mano del partido es oro y empieza quien tiene el 2 de
          oro. Después empieza quien está a la derecha del que empezó la mano anterior, y el triunfo lo marca la última
          carta que se repartió (de a 3, la que sobra).
        </p>
      </>
    ),
  },
  {
    id: 'sobra',
    titulo: 'La carta que sobra (de a 3)',
    cuerpo: (
      <>
        <p>
          En la primera mano está boca abajo. Quien tiene el 2 de oro la cambia sin mostrarla y empieza. Si la que sobra es
          el 2 de oro, empieza quien tiene el 4 de oro.
        </p>
        <p>En las demás manos está a la vista y se cambia sola según cuál sea:</p>
        <ul>
          <li>As, 3, rey, caballo o sota: la levanta quien tiene el 7 de ese palo, y después quien tiene el 2 levanta ese 7.</li>
          <li>7, 6 o 5: la levanta quien tiene el 2 de ese palo.</li>
          <li>4 o 2: no se cambia.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'bazas',
    titulo: 'Las bazas',
    cuerpo: (
      <p>
        Una baza es una vuelta: cada uno tira una carta, en sentido hacia la derecha. Se la lleva el triunfo más fuerte y,
        si no hay triunfos, la carta más fuerte del palo que salió. Quien se la lleva sale en la siguiente.
      </p>
    ),
  },
  {
    id: 'obligaciones',
    titulo: 'Qué carta se puede tirar',
    cuerpo: (
      <>
        <p>El que sale tira cualquiera. Los demás, en este orden:</p>
        <ol>
          <li>Si tenés el palo de salida, tirás de ese palo. Si alguna le gana a la que va ganando, tiene que ser una de esas.</li>
          <li>Si no tenés el palo y tenés un triunfo que le gana a la que va ganando, tenés que tirar uno de esos.</li>
          <li>Si no podés ninguna de las dos cosas, tirás cualquiera. Un triunfo más chico que el que ya está no es obligatorio.</li>
        </ol>
        <p>El juego no te deja tirar una carta que no corresponde, así que no hay renuncio.</p>
      </>
    ),
  },
  {
    id: 'cantos',
    titulo: 'Los cantos',
    cuerpo: (
      <>
        <p>
          Se canta después de llevarte una baza y antes de salir, con las dos cartas todavía en la mano. Cantar no es
          obligatorio y se hace de a un canto por baza.
        </p>
        <ul>
          <li>
            <strong>Las cuarenta:</strong> rey y caballo del triunfo. Suman 40 puntos.
          </li>
          <li>
            <strong>Las veinte:</strong> rey y caballo de otro palo. Suman 20 puntos.
          </li>
          <li>
            <strong>Tute:</strong> los cuatro reyes o los cuatro caballos. Ganás la mano en el acto y pierden todos los
            demás.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'conteo',
    titulo: 'El conteo',
    cuerpo: <p>Al final de la mano cada uno suma las cartas que levantó y sus cantos. Quien se lleva la última baza suma 10 más.</p>,
  },
  {
    id: 'pierde',
    titulo: 'Quién pierde la mano',
    cuerpo: (
      <>
        <p>Cuentan solo los que se llevaron al menos una baza. El que no hizo ninguna se salva, salvo en el capote o el tute.</p>
        <table>
          <thead>
            <tr>
              <th>Situación</th>
              <th>Puntos de ejemplo</th>
              <th>Pierde</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Dos hicieron bazas</td>
              <td>90 y 40</td>
              <td>El de 40</td>
            </tr>
            <tr>
              <td>Tres o más hicieron bazas</td>
              <td>60, 40, 30 y uno sin bazas</td>
              <td>El de 40 (el del medio)</td>
            </tr>
            <tr>
              <td>Cuatro hicieron bazas</td>
              <td>60, 40, 20 y 10</td>
              <td>Los de 40 y 20</td>
            </tr>
            <tr>
              <td>Empate con alguien en el medio</td>
              <td>60, 60, 40 y 10</td>
              <td>Solo el de 40</td>
            </tr>
            <tr>
              <td>Empate sin nadie en el medio</td>
              <td>60, 60 y 10</td>
              <td>Los tres</td>
            </tr>
          </tbody>
        </table>
        <p>
          <strong>Capote:</strong> si una sola persona se lleva todas las bazas, pierden todos los demás. Pero si esa persona
          cantó, pierde ella sola.
        </p>
      </>
    ),
  },
  {
    id: 'partido',
    titulo: 'El partido',
    cuerpo: (
      <>
        <p>
          Cada mano perdida es una derrota. Al llegar al límite elegido (2, 3 o 4) quedás afuera. El partido termina cuando
          quedan menos de tres, y ganan los que quedan.
        </p>
        <p>
          Si todos los que siguen llegan al límite en la misma mano, se juega una vuelta de desempate: quien la pierde queda
          afuera. Si la pierden todos, se repite.
        </p>
      </>
    ),
  },
];

export function ReglasCompletas() {
  const ir = (id: string) => document.getElementById(`regla-${id}`)?.scrollIntoView({ behavior: 'smooth' });
  return (
    <div className="texto">
      <nav className="indice" aria-label="Índice de las reglas">
        {SECCIONES.map((s) => (
          <button key={s.id} type="button" className="secundario chico" onClick={() => ir(s.id)}>
            {s.titulo}
          </button>
        ))}
      </nav>
      {SECCIONES.map((s) => (
        <section key={s.id} id={`regla-${s.id}`}>
          <h2>{s.titulo}</h2>
          {s.cuerpo}
        </section>
      ))}
      <p>
        Basado en el{' '}
        <a href="https://tute.com.ar/reglamento.html" target="_blank" rel="noreferrer">
          reglamento de tute.com.ar
        </a>
        .
      </p>
    </div>
  );
}

/** Lo que se abre con "?" en la mesa: un resumen, y desde ahí el reglamento entero. */
export function Ayuda({ cerrar, completas = false }: { cerrar: () => void; completas?: boolean }) {
  const [todo, setTodo] = useState(completas);
  return (
    <div className="velo">
      <div className="papel ayuda" role="dialog" aria-label={todo ? 'Reglas completas' : 'Ayuda'}>
        <h2>{todo ? 'Reglas' : 'Ayuda'}</h2>
        {todo ? (
          <ReglasCompletas />
        ) : (
          <div className="texto">
            <p>
              <strong>De más fuerte a menos:</strong> as (11), 3 (10), rey (4), caballo (3), sota (2), 7, 6, 5, 4, 2.
            </p>
            <p>
              <strong>Tenés que:</strong> seguir el palo y matar si podés. Sin ese palo, matar con triunfo si podés.
            </p>
            <p>
              <strong>Cantos</strong> (después de ganar una baza): rey y caballo de triunfo, 40; de otro palo, 20. Cuatro
              reyes o cuatro caballos, tute.
            </p>
            <p>
              <strong>Pierde:</strong> entre los que hicieron bazas, los del medio. Con dos, el de menos puntos. La última
              baza suma 10.
            </p>
            <p>
              <strong>Capote:</strong> pierden los demás, salvo que quien lo hizo haya cantado.
            </p>
            <button type="button" className="secundario" onClick={() => setTodo(true)}>
              Ver reglas completas
            </button>
          </div>
        )}
        <button type="button" onClick={cerrar}>
          Cerrar
        </button>
      </div>
    </div>
  );
}
