import { useState } from 'react';
import { crearPartido, type Estado, type Reglas } from '../motor';
import { Palos } from './Cartas';
import { guardarAjustes, guardarPartido, leerAjustes, leerPartido } from './guardado';
import { Mesa } from './Mesa';
import { Inicio, NuevoPartido, PantallaAjustes, PantallaReglas } from './Pantallas';
import { YO } from './textos';

type Pantalla = 'inicio' | 'nuevo' | 'reglas' | 'ajustes' | 'mesa';

/** `?semilla=7` repite siempre las mismas cartas: sirve para probar. */
function nuevaSemilla(): number {
  const fija = new URLSearchParams(location.search).get('semilla');
  return fija ? Number(fija) : Math.floor(Math.random() * 2 ** 31);
}

export function App() {
  const [pantalla, setPantalla] = useState<Pantalla>('inicio');
  const [partido, setPartido] = useState<Estado | null>(leerPartido);
  const [ajustes, setAjustes] = useState(leerAjustes);
  const enCurso = partido !== null && partido.fase !== 'fin-partido' && !partido.jugadores[YO]!.eliminado;
  const inicio = () => setPantalla('inicio');

  const empezar = (reglas: Reglas) => {
    setPartido(crearPartido(reglas, nuevaSemilla()));
    setPantalla('mesa');
  };

  return (
    <>
      <Palos />
      {pantalla === 'inicio' && (
        <Inicio hayPartido={enCurso} continuar={() => setPantalla('mesa')} ir={setPantalla} />
      )}
      {pantalla === 'nuevo' && <NuevoPartido empezar={empezar} volver={inicio} pisa={enCurso} />}
      {pantalla === 'reglas' && <PantallaReglas volver={inicio} />}
      {pantalla === 'ajustes' && (
        <PantallaAjustes
          ajustes={ajustes}
          cambiar={(a) => {
            setAjustes(a);
            guardarAjustes(a);
          }}
          volver={inicio}
        />
      )}
      {pantalla === 'mesa' && partido && (
        <Mesa
          estado={partido}
          ajustes={ajustes}
          alCambiar={setPartido}
          alSalir={inicio}
          alTerminar={() => {
            guardarPartido(null);
            setPartido(null);
            setPantalla('nuevo');
          }}
        />
      )}
    </>
  );
}
