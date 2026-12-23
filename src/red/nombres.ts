/**
 * Filtro básico para las salas abiertas, donde se ve el nombre de gente desconocida.
 * Compara palabras enteras, para no tachar nombres que apenas las contienen.
 */
const PROHIBIDAS = new Set(
  (
    'puto puta putos putas pelotudo pelotuda boludo boluda forro forra concha conchudo conchuda pija verga poronga ' +
    'choto chota garcha orto culo culiado culiada mierda cagon cagona trolo trola sorete hdp lcdtm ptm ' +
    'maricon marica mogolico mogolica tarado tarada idiota imbecil negrodemierda hijodeputa nazi hitler ' +
    'fuck shit bitch nigger cunt dick'
  ).split(' '),
);

const CIFRAS: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's' };

export function nombrePublico(nombre: string): string {
  const plano = String(nombre)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[013457@$]/g, (c) => CIFRAS[c]!);
  const palabras = plano.split(/[^a-z]+/).filter(Boolean);
  const insulto = [...palabras, palabras.join('')].some((p) => PROHIBIDAS.has(p));
  return insulto ? 'Jugador' : nombre;
}
