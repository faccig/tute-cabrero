/** El ritmo del partido: pausas para ver qué pasó y turnos de los rivales. */
import { useEffect, useRef, useState } from 'react';
import { aplicar, vistaDe, type Estado, type Jugada } from '../motor';
import { guardarPartido, type Ajustes } from './guardado';
import { sonar } from './sonido';
import { YO } from './textos';

export const PAUSA_DE_BAZA = 2600;

/** Milisegundos para mirar lo que acaba de pasar, antes de seguir. */
function pausaDe(estado: Estado): number {
  const hay = (tipo: string) => estado.eventos.some((e) => e.tipo === tipo);
  if (hay('canto')) return 2000;
  if (hay('baza')) return PAUSA_DE_BAZA;
  if (hay('reparto')) return 900;
  return 0;
}

const PENSAR = 750;

export const factorDe = (ajustes: Ajustes): number => (ajustes.velocidad === 'rapida' ? 0.4 : 1);

export function usePartida(estado: Estado, alCambiar: (e: Estado) => void, ajustes: Ajustes, detenido: boolean) {
  const factor = factorDe(ajustes);
  /** El último estado cuya pausa ya terminó. */
  const [asentado, setAsentado] = useState<Estado | null>(null);
  const enPausa = pausaDe(estado) > 0 && asentado !== estado;
  const sonado = useRef<Estado | null>(null);

  useEffect(() => {
    guardarPartido(estado);
    if (sonado.current !== estado && ajustes.sonido) sonar(estado.eventos);
    sonado.current = estado;
  }, [estado, ajustes.sonido]);

  useEffect(() => {
    if (!enPausa) return;
    const t = setTimeout(() => setAsentado(estado), pausaDe(estado) * factor);
    return () => clearTimeout(t);
  }, [estado, enPausa, factor]);

  useEffect(() => {
    const { turno } = estado;
    if (detenido || enPausa || estado.fase !== 'jugando' || turno === null || turno === YO) return;
    const rival = new Worker(new URL('./rival.worker.ts', import.meta.url), { type: 'module' });
    let jugada: Jugada | null = null;
    let pensado = false;
    const jugar = () => {
      if (jugada && pensado) alCambiar(aplicar(estado, jugada));
    };
    rival.onmessage = (e: MessageEvent<Jugada>) => {
      jugada = e.data;
      jugar();
    };
    rival.postMessage(vistaDe(estado, turno));
    const t = setTimeout(() => {
      pensado = true;
      jugar();
    }, PENSAR * factor);
    return () => {
      clearTimeout(t);
      rival.terminate();
    };
  }, [estado, detenido, enPausa, factor, alCambiar]);

  return { enPausa };
}
