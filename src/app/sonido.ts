/** Sonidos sintetizados, sin archivos. */
import type { Evento } from '../motor';

let audio: AudioContext | null = null;

function nota(frecuencia: number, inicio: number, duracion: number, volumen: number) {
  const ctx = audio!;
  const osc = ctx.createOscillator();
  const gan = ctx.createGain();
  const t = ctx.currentTime + inicio;
  osc.type = 'triangle';
  osc.frequency.value = frecuencia;
  gan.gain.setValueAtTime(volumen, t);
  gan.gain.exponentialRampToValueAtTime(0.001, t + duracion);
  osc.connect(gan).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duracion);
}

export function sonar(eventos: readonly Evento[]): void {
  if (typeof AudioContext === 'undefined') return;
  audio ??= new AudioContext();
  void audio.resume().catch(() => {});
  for (const e of eventos) {
    if (e.tipo === 'carta') nota(190, 0, 0.07, 0.12);
    if (e.tipo === 'baza') nota(330, 0.2, 0.15, 0.08);
    if (e.tipo === 'canto') [523, 659, 784].forEach((f, i) => nota(f, i * 0.12, 0.25, 0.12));
    if (e.tipo === 'fin-mano') [392, 294].forEach((f, i) => nota(f, 0.3 + i * 0.18, 0.3, 0.1));
  }
}
