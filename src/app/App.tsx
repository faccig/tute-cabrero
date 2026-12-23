import { useState } from 'react';
import { crearPartido, type Estado, type Reglas } from '../motor';
import { Palos } from './Cartas';
import { guardarAjustes, guardarPartido, leerAjustes, leerPartido } from './guardado';
import { EnLinea, SERVIDOR } from './EnLinea';
import { MesaSolo } from './MesaSolo';
import { Inicio, NuevoPartido, PantallaAjustes, PantallaReglas } from './Pantallas';
import { YO } from './textos';

type Pantalla = 'inicio' | 'nuevo' | 'reglas' | 'ajustes' | 'mesa' | 'amigos';

/** `?semilla=7` repite siempre las mismas cartas: sirve para probar. */
function nuevaSemilla(): number {
  const fija = new URLSearchParams(location.search).get('semilla');
  return fija ? Number(fija) : Math.floor(Math.random() * 2 ** 31);
}

export function App() {
  /** El código que trae un link de invitación (`?mesa=ABCD`). */
  const [invitado, setInvitado] = useState(() => (new URLSearchParams(location.search).get('mesa') ?? '').toUpperCase().slice(0, 4));
  const [pantalla, setPantalla] = useState<Pantalla>(SERVIDOR && invitado ? 'amigos' : 'inicio');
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
        <Inicio enLinea={SERVIDOR !== ''} hayPartido={enCurso} continuar={() => setPantalla('mesa')} ir={setPantalla} />
      )}
      {pantalla === 'nuevo' && <NuevoPartido empezar={empezar} volver={inicio} pisa={enCurso} />}
      {pantalla === 'amigos' && (
        <EnLinea
          ajustes={ajustes}
          invitado={invitado}
          volver={() => {
            setInvitado('');
            history.replaceState(null, '', location.pathname);
            inicio();
          }}
        />
      )}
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
        <MesaSolo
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
