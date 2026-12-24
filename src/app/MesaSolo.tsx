/** Una persona contra el sistema: todo pasa en el navegador. */
import { useState } from 'react';
import { aplicar, vistaDe, type Estado } from '../motor';
import type { Ajustes } from './guardado';
import { Mesa, useCambios } from './Mesa';
import { YO } from './textos';
import { usePartida } from './usePartida';

interface Props {
  estado: Estado;
  ajustes: Ajustes;
  alCambiar: (e: Estado) => void;
  alSalir: () => void;
  alTerminar: () => void;
}

export function MesaSolo({ estado, ajustes, alCambiar, alSalir, alTerminar }: Props) {
  const vista = vistaDe(estado, YO);
  const cambios = useCambios(vista);
  const [ayuda, setAyuda] = useState(false);
  const { enPausa } = usePartida(estado, alCambiar, ajustes, cambios[0] || ayuda);
  return (
    <Mesa
      vista={vista}
      ajustes={ajustes}
      enPausa={enPausa}
      cambios={cambios}
      alAyudar={setAyuda}
      alJugar={(accion) => alCambiar(aplicar(estado, accion))}
      alRepartir={() => alCambiar(aplicar(estado, { tipo: 'repartir' }))}
      alSalir={alSalir}
      salidas={[{ texto: 'Jugar de nuevo', accion: alTerminar }]}
    />
  );
}
