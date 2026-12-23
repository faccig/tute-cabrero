/** Lo que se guarda en el navegador: el partido en curso y los ajustes. */
import { vistaDe, type Estado } from '../motor';

export interface Ajustes {
  velocidad: 'normal' | 'rapida';
  sonido: boolean;
}

const CLAVE_PARTIDO = 'tute.partido';
const CLAVE_AJUSTES = 'tute.ajustes';

/** El navegador puede negar el almacenamiento (modo privado): se juega igual, sin guardar. */
function leer(clave: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? 'null');
  } catch {
    return null;
  }
}

function escribir(clave: string, valor: unknown): void {
  try {
    if (valor === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    /* sin guardado */
  }
}

export function leerPartido(): Estado | null {
  const estado = leer(CLAVE_PARTIDO) as Estado | null;
  if (!estado) return null;
  try {
    vistaDe(estado, 0); // si lo guardado está roto o es viejo, falla acá
    return estado;
  } catch {
    return null;
  }
}

export const guardarPartido = (estado: Estado | null): void => escribir(CLAVE_PARTIDO, estado);

export const leerAjustes = (): Ajustes => ({
  velocidad: 'normal',
  sonido: true,
  ...(leer(CLAVE_AJUSTES) as Partial<Ajustes> | null),
});

export const guardarAjustes = (ajustes: Ajustes): void => escribir(CLAVE_AJUSTES, ajustes);
