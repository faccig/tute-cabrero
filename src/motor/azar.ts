/** Azar reproducible: la misma semilla y el mismo número de mano dan la misma mezcla. */

function generador(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mezclar<T>(elementos: readonly T[], semilla: number, numeroDeMano: number): T[] {
  const azar = generador((semilla ^ Math.imul(numeroDeMano, 0x9e3779b1)) >>> 0);
  const mazo = [...elementos];
  for (let i = mazo.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [mazo[i], mazo[j]] = [mazo[j]!, mazo[i]!];
  }
  return mazo;
}
