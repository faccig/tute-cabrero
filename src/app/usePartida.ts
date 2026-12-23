/** El ritmo del partido: pausas para ver qué pasó y turnos de los rivales. */
import { useEffect, useRef, useState } from 'react';
import { aplicar, vistaDe, type Estado, type Evento, type Jugada } from '../motor';
import { pausaDe } from '../red/ritmo';
import { guardarPartido, type Ajustes } from './guardado';
import { sonar } from './sonido';
import { YO } from './textos';

const PENSAR = 750;

export const factorDe = (ajustes: Ajustes): number => (ajustes.velocidad === 'rapida' ? 0.4 : 1);

/** Verdadero mientras hay que dejar mirar lo que trajo esta jugada. */
export function usePausa(estado: { eventos: Evento[] } | null, factor: number): boolean {
  /** El último estado cuya pausa ya terminó. */
  const [asentado, setAsentado] = useState<object | null>(null);
  const enPausa = estado !== null && pausaDe(estado) > 0 && asentado !== estado;

  useEffect(() => {
    if (!enPausa) return;
    const t = setTimeout(() => setAsentado(estado), pausaDe(estado!) * factor);
    return () => clearTimeout(t);
  }, [estado, enPausa, factor]);

  return enPausa;
}

export function usePartida(estado: Estado, alCambiar: (e: Estado) => void, ajustes: Ajustes, detenido: boolean) {
  const factor = factorDe(ajustes);
  const enPausa = usePausa(estado, factor);
  const sonado = useRef<Estado | null>(null);

  useEffect(() => {
    guardarPartido(estado);
    if (sonado.current !== estado && ajustes.sonido) sonar(estado.eventos);
    sonado.current = estado;
  }, [estado, ajustes.sonido]);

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
