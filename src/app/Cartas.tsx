/** Cartas españolas dibujadas acá (SVG propio). */
import { numeroDe, paloDe, type Carta, type Palo } from '../motor';

const COLOR: Record<Palo, string> = { oro: '#b97f00', copa: '#b3261e', espada: '#1f5f99', basto: '#2e6b30' };

/** Los cuatro palos, definidos una sola vez y reutilizados con <use>. */
export function Palos() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <symbol id="palo-oro" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="11" fill="#f2b705" stroke="#8a5a00" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="7" fill="none" stroke="#8a5a00" strokeWidth="1.2" />
        <path d="M12 7l1.5 3.5L17 12l-3.5 1.5L12 17l-1.5-3.5L7 12l3.5-1.5z" fill="#c0392b" />
      </symbol>
      <symbol id="palo-copa" viewBox="0 0 24 24">
        <path d="M4 2h16c0 8-3 11-6.5 12v4l4 2v2h-11v-2l4-2v-4C7 13 4 10 4 2z" fill="#c62f25" stroke="#6e130e" strokeWidth="1.2" />
        <path d="M5 5h14" stroke="#f2b705" strokeWidth="2" />
      </symbol>
      <symbol id="palo-espada" viewBox="0 0 24 24">
        <path d="M12 0l3 5v11H9V5z" fill="#8fc1ea" stroke="#1d4e7c" strokeWidth="1.2" />
        <path d="M5 16h14v3H5z" fill="#f2b705" stroke="#8a5a00" />
        <path d="M10.5 19h3v5h-3z" fill="#7a4a21" />
      </symbol>
      <symbol id="palo-basto" viewBox="0 0 24 24">
        <path d="M9 23L8 9C5 7 6 1 12 1s7 6 4 8l-1 14z" fill="#3f8a3a" stroke="#1d4a1f" strokeWidth="1.2" />
        <path d="M8 13l-4-3M16 15l4-3" stroke="#7a4a21" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="11" cy="6" r="1.4" fill="#cde8a8" />
        <circle cx="13" cy="15" r="1.2" fill="#cde8a8" />
      </symbol>
    </svg>
  );
}

export function IconoPalo({ palo, tam = 18 }: { palo: Palo; tam?: number }) {
  return (
    <svg width={tam} height={tam} aria-hidden="true">
      <use href={`#palo-${palo}`} width={tam} height={tam} />
    </svg>
  );
}

/** Dónde van los símbolos de las cartas del 1 al 7 (centro x, centro y, tamaño). */
const PUNTAS: Record<number, [number, number, number][]> = {
  1: [[30, 48, 36]],
  2: [[30, 31, 22], [30, 66, 22]],
  3: [[30, 25, 19], [30, 48, 19], [30, 71, 19]],
  4: [[19, 31, 19], [41, 31, 19], [19, 66, 19], [41, 66, 19]],
  5: [[19, 27, 18], [41, 27, 18], [30, 48, 18], [19, 69, 18], [41, 69, 18]],
  6: [[19, 25, 17], [41, 25, 17], [19, 48, 17], [41, 48, 17], [19, 71, 17], [41, 71, 17]],
  7: [[19, 23, 16], [41, 23, 16], [30, 37, 16], [19, 52, 16], [41, 52, 16], [19, 73, 16], [41, 73, 16]],
};

/** Sota de pie, caballo montado y rey con corona. */
function Figura({ numero, color }: { numero: number; color: string }) {
  const y = numero === 11 ? -10 : 0;
  return (
    <g stroke="#3b2a1a" strokeWidth="1">
      {numero === 11 && (
        <path d="M12 76l3-16q2-8 12-8h12l5-12 8 6-3 9-6 1v20h-5l-2-11H24l-3 11z" fill="#c9955c" />
      )}
      <g transform={`translate(0 ${y})`}>
        <path d={numero === 11 ? 'M22 62l3-20h11l4 20z' : 'M17 76l7-36h12l7 36z'} fill={color} />
        <circle cx="30" cy="33" r="7.5" fill="#f3cfa5" />
        {numero === 12 && <path d="M21 28l-1-13 6 6 4-8 4 8 6-6-1 13z" fill="#f2b705" />}
        {numero === 11 && <path d="M21 29q9-13 18 0z" fill={color} />}
        {numero === 10 && <path d="M21 29q2-10 17-9l4-6-1 10-3 5z" fill={color} />}
        {numero === 12 && <path d="M25 41q5 9 10 0z" fill="#eee" />}
      </g>
    </g>
  );
}

export function CartaSvg({ carta }: { carta: Carta }) {
  const palo = paloDe(carta);
  const numero = numeroDe(carta);
  const simbolo = (x: number, y: number, t: number, clave?: number) => (
    <use key={clave} href={`#palo-${palo}`} x={x - t / 2} y={y - t / 2} width={t} height={t} />
  );
  // La "pinta": los cortes del marco dicen el palo (oro 0, copa 1, espada 2, basto 3).
  const cortes = ['oro', 'copa', 'espada', 'basto'].indexOf(palo);
  return (
    <svg viewBox="0 0 60 92" className="carta-svg" aria-hidden="true">
      <rect x="0.5" y="0.5" width="59" height="91" rx="5" fill="#fdf8ea" stroke="#5b4636" />
      <rect x="4" y="4" width="52" height="84" rx="2" fill="none" stroke={COLOR[palo]} strokeWidth="0.8" />
      {Array.from({ length: cortes }, (_, i) => {
        const x = 30 + (i - (cortes - 1) / 2) * 7;
        return <path key={i} d={`M${x - 2} 4h4M${x - 2} 88h4`} stroke="#fdf8ea" strokeWidth="3" />;
      })}
      {numero <= 7 ? (
        PUNTAS[numero]!.map(([x, y, t], i) => simbolo(x, y, t, i))
      ) : (
        <>
          <Figura numero={numero} color={COLOR[palo]} />
          {simbolo(46, 19, 17)}
        </>
      )}
      <rect x="2" y="2" width="14" height="25" rx="3" fill="#fdf8ea" />
      <text x="9" y="15" textAnchor="middle" fontSize="15" fontWeight="700" fill={COLOR[palo]}>
        {numero}
      </text>
      {simbolo(9, 22, 10)}
      <text x="51" y="84" textAnchor="middle" fontSize="11" fontWeight="700" fill={COLOR[palo]}>
        {numero}
      </text>
    </svg>
  );
}

export function Dorso() {
  return <span className="dorso" />;
}
